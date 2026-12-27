import re,json
phrases={
'AddItem':['add {Item}','add {Item} to my {Store} list','add {Item} to {Store}','add {Quantity} of {Item} to {Store}'],
'ReadList':['read my shopping list','what is on my {Store} list','what is left at {Store}','read trip {Trip}'],
'RemoveItem':['remove {Item}','remove {Item} from my {Store} list'],
'Purchased':['mark {Item} as purchased','mark {Item} purchased at {Store}'],
'UndoPurchase':['put {Item} back on my shopping list','undo purchase of {Item}'],
'MoveItem':['move {Item} to {Value}','put {Item} on my {Value} list instead of {Store}'],
'CreateTrip':['create trip {Trip}','create a shopping trip for {Day}'],
'ListTrips':['list trips','list my upcoming trips'],
'TripStores':['list stores for {Trip}'],
'AddStore':['add store {Store} to {Trip}'],
'RemoveStore':['remove store {Store} from {Trip}'],
'RenameTrip':['rename trip {Trip} to {Value}'],
'FinishTrip':['finish trip {Trip}'],'ReopenTrip':['reopen trip {Trip}'],'DeleteTrip':['delete trip {Trip}'],
'ChooseStore':['store {Store}','{Store}'],'ChooseTrip':['trip {Trip}']}
types={'Item':['milk','dog food','paper towels','eggs','laundry detergent','bread','vegetables'],'Store':['Walmart','Big Y','Unsorted','grocery'],'Trip':['weekend','Saturday','groceries','weekly'],'Value':['Walmart','Big Y','groceries','Saturday']}
intents=[dict(name=k,samples=v,slots=[dict(name=n,type={'Day':'AMAZON.DATE','Quantity':'AMAZON.NUMBER'}.get(n,n.upper()+'_NAME')) for n in sorted(set(re.findall(r'{(\w+)}',' '.join(v))))]) for k,v in phrases.items()]
intents+=[dict(name='AMAZON.'+i+'Intent',samples=[]) for i in ['Help','Cancel','Stop','Yes','No','Next','Fallback']]
model=dict(invocationName='all days',intents=intents,types=[dict(name=k.upper()+'_NAME',values=[dict(name=dict(value=x)) for x in v]) for k,v in types.items()])
json.dump(dict(interactionModel=dict(languageModel=model)),open('en-US.json','w'),indent=2)
