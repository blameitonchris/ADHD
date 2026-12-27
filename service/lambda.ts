import { CognitoJwtVerifier } from 'aws-jwt-verify'
import {
  DynamoDBClient,
  GetItemCommand,
  PutItemCommand,
  UpdateItemCommand,
} from '@aws-sdk/client-dynamodb'
import { run, type Repo } from './api'
import { reply } from './skill'
const { POOL, WEB_CLIENT, SKILL_CLIENT, SKILL_ID, TABLE } = process.env
const db = new DynamoDBClient({})
const repo: Repo = {
  async load(subject) {
    const { Item } = await db.send(
      new GetItemCommand({
        TableName: TABLE,
        Key: { subject: { S: subject } },
        ConsistentRead: true,
      }),
    )
    return Item
      ? JSON.parse(Item.record.S!)
      : { version: 0, lists: [], details: false, voice: false, recent: [] }
  },
  async put(subject, next) {
    await db.send(
      new PutItemCommand({
        TableName: TABLE,
        Item: {
          subject: { S: subject },
          revision: { N: String(next.version) },
          record: { S: JSON.stringify(next) },
        },
        ConditionExpression:
          next.version === 1 ? 'attribute_not_exists(subject)' : 'revision = :old',
        ExpressionAttributeValues:
          next.version === 1 ? undefined : { ':old': { N: String(next.version - 1) } },
      }),
    )
  },
}
const verify = CognitoJwtVerifier.create({ userPoolId: POOL!, tokenUse: 'access', clientId: null })
async function authorized(event: any, assistant: boolean) {
  const system = event.context?.System
  if (
    assistant &&
    (!SKILL_ID ||
      system?.application?.applicationId !== SKILL_ID ||
      event.session?.application?.applicationId !== SKILL_ID ||
      !(Math.abs(Date.now() - Date.parse(event.request.timestamp)) < 150000))
  )
    return reply('Request unavailable.')
  const clientId = assistant ? SKILL_CLIENT : WEB_CLIENT
  if (!clientId || WEB_CLIENT === SKILL_CLIENT) throw Error('configuration')
  const token = assistant
    ? system.user?.accessToken
    : /^Bearer (\S+)$/.exec(event.headers?.authorization || '')?.[1]
  let sub: string
  try {
    const claims = await verify.verify(token || '', {
      clientId,
      scope: assistant ? 'shopping/voice' : 'shopping/sync',
    })
    sub = claims.sub
    if (!sub) throw Error('identity')
  } catch {
    return assistant
      ? reply('Link your shopping account in the Alexa app.', undefined, true)
      : { statusCode: 401 }
  }
  try {
    // Shared budget across Lambda instances. TTL deletes only these rate buckets.
    const minute = Math.floor(Date.now() / 60000)
    await db
      .send(
        new UpdateItemCommand({
          TableName: TABLE,
          Key: { subject: { S: 'limit#' + sub + '#' + minute } },
          UpdateExpression: 'SET expiresAt = :ttl ADD calls :one',
          ConditionExpression: 'attribute_not_exists(calls) OR calls < :limit',
          ExpressionAttributeValues: {
            ':ttl': { N: String((minute + 3) * 60) },
            ':one': { N: '1' },
            ':limit': { N: '60' },
          },
        }),
      )
      .catch((error) => {
        if (error.name === 'ConditionalCheckFailedException') throw Error('rate')
        throw error
      })
    return await run(repo, sub, event, assistant)
  } catch (error) {
    if (error instanceof Error && error.message === 'rate')
      return assistant ? reply('Please wait a minute and try again.') : { statusCode: 429 }
    return assistant ? reply('Shopping is unavailable. Try again later.') : { statusCode: 503 }
  }
}
// Deploy as separate functions. Only the ASK trigger can invoke alexa.
export const alexa = (event: any) => authorized(event, true)
export const shopping = (event: any) => authorized(event, false)
