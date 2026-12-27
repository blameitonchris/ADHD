# Alexa shopping setup

**Development only. The skill is unpublished.** You can use Talk It Out and Smart Errand Bundling today without an Amazon account. The proposed skill works with the app's own lists. It has no access to Amazon’s built-in shopping list.

## For a tester after activation

1. Wait for the owner to enable a private test. Use your invited Amazon account. Looking for a public listing now will not work.
2. In ADHD, export a backup. Open Settings → Voice Assistants & Connections → Connected Shopping. Sign in and select only trips you want on the speaker. Review both copies, allow Alexa and confirm sync. Use one test account per library.
3. In the Alexa app open More → Skills & Games → Your Skills → Dev or use the approved beta invitation. Choose the development skill and enable it. Sign in at the account provider screen with the same shopping account. Stop if the domain is unexpected. Never dictate a password.
4. Try “Alexa, ask All Days to add milk to my Big Y list.” The name is provisional. Answer a clarification with “store Big Y” or “trip Weekend”. Wait for “Saved.” In ADHD refresh Connected Shopping and review before confirming. Check the trip itself.
5. Missing an item? Check for the same account, selected trip, successful save, online connection, and conflicts before repeating. An open browser is unnecessary for the skill to save on the server. Device copies update during review.
6. Anyone near the speaker could change this library. Leave name reading off. To stop access, uncheck Alexa permission and confirm sync, then disable the skill in Alexa. Disconnect the browser separately. Unlinking leaves existing lists intact.

## Developer checklist after owner approval

1. Sign in to the [Amazon Developer Console](https://developer.amazon.com/alexa/console/ask) with the project account, or register and complete the developer profile. Choose Create Skill, English (US), custom model, own backend, start from scratch. Record the generated skill ID in the private deployment configuration.
2. Import [en-US.json](service/en-US.json) under Interaction Model → JSON Editor. Build and resolve locale validation. Check the [invocation rules](https://developer.amazon.com/en-US/docs/alexa/custom-skills/choose-the-invocation-name-for-a-custom-skill.html) for “all days”, availability and brand rights. Test slot recognition, quantities and homophones. Update the model, guide and example phrases together if the name changes.
3. Follow [backend setup](CONNECTED_SHOPPING_SETUP.md). Configure the skill endpoint with the Alexa function ARN in the supported region. Restrict its Alexa Skills Kit trigger to this skill ID. Keep function URLs disabled. Public HTTP requests must never be forwarded into that function.
4. Under [Account Linking](https://developer.amazon.com/en-US/docs/alexa/account-linking/understand-account-linking.html) use authorization code grant, Cognito hosted domain plus /oauth2/authorize and /oauth2/token, the dedicated confidential Alexa client and scope shopping/voice. Register only the exact regional redirect URLs shown by Amazon. Use HTTP Basic client authentication and enable S256 PKCE where supported. Amazon handles state, the redirect and refresh. Store the client secret only in the provider and Alexa console. Check revocation, wrong audience, expiration and denial with sandbox users.
5. Enable testing in Development. Use the ASK simulator and then a linked Echo. Try every row of [the reference](VOICE_COMMAND_REFERENCE.md), invalid requests, missing account, two unrelated users, retries, stale confirmation, offline phone and online reconciliation. Check what the speaker actually says. Avoid logging speech or tokens. Development accounts require permitted access. Private beta invites need owner approval.
6. Before certification supply verified privacy, support and deletion URLs, artwork, descriptions, example phrases and review instructions. Review permissions, security, accessibility, child-directed classification, country availability and current certification requirements. Certification, beta invitations and publication remain separate owner decisions.
