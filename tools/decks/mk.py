import json
from gen import *
REF={"noir-deco":["9ac01358-100d-456a-88ec-a79e7f521d2e","1d512840-19f5-41c0-aa34-c53ea99ffb31"],"atelier-sketch":["34403bb5-89e2-4e2b-982d-3ba3f4accc3f","59b0eb7a-badf-4bf6-9c40-199721f1b3d0"],"celeste":["f364727d-3c43-4faa-9754-8e76889cb458","7ebdc912-b14c-46b6-90fb-3680cd40d9ac"],"rose-baroque":["093d1519-75db-466c-9e32-e8e0b219bede","79068f88-1dc3-468b-a32a-108d00206749"],"angels":["6fb0cda6-6d6a-4bfd-9f06-c69df382fcab","f75284e1-606f-4868-a6eb-d169b2c5319c"]}
def req(i,model,prompt,ar,refs,extra):
    return {"index":i,"params":{"model":model,"prompt":prompt,"aspect_ratio":ar,"use_unlim":True,"use_case":"illustration","medias":[{"role":"image_references","value":r} for r in refs],**extra}}
M={"nano":("nano_banana_pro",{"resolution":"2k"}),"gpt":("gpt_image_2_6",{"resolution":"2k","quality":"medium"}),"see":("seedream_v5_pro",{"resolution":"2k"})}

def deck(slug,refs=None,ns=None,old=True):
    st=(D if old else D2)[slug]; mo,ex=M["gpt"]
    return [req(i,mo,sheet2(st,x,bool(refs)),"2:3",refs or [],ex) for i,x in enumerate(ns)]
def fix(items,slug_refs):  # items: [(slug,[4 cards])]
    mo,ex=M["gpt"]; return [req(i,mo,sheet2({**D,**D2}[s],x,True),"2:3",slug_refs[s],ex) for i,(s,x) in enumerate(items)]
if __name__=="__main__":
    q=[]
    for d in ["noir-deco","celeste","angels","rose-baroque","atelier-sketch"]:
        q+=[(d,x) for x in plan()]
    json.dump({"what":[[d,x] for d,x in q],"b":[fix(q[i:i+6],REF) for i in range(0,len(q),6)]},open("plan1.json","w"))
    json.dump({"r":[req(i,"gpt_image_2_6",sheet2(D2[d],[3,6,17,19],False),"2:3",[],M["gpt"][1]) for i,d in enumerate(D2)]},open("new0.json","w"))
    print(len(q))
