// Every named person and all 22 shirts can be called over at a break in play.
// The stand and pitch groups use a representative for background spectators.
const company={officials:[23,24,0,1,9],opposition:[5,6,10],crew:[],home:[],away:[]};
function guest(group,name,x,z,id,kit,lines,number){
 const i=castList.length;
 company[group].push(i);
 castList.push([name,x,z,id,kit,"idle",number]);
 exchanges.push(lines);
}
guest("crew","Rail regular",-17,3.3,15,0,[
 ["Mela, do you want that pastizz or shall I eat it?","Split it with Nicky, please.","I’ll take it after the hearing. Keep it warm.","I haven’t got all season.","He’s bought me one already."],
 ["I’ve got a bet on you lasting eighty minutes.","I’m touched by your faith in me.","Double or quits. I’ll be gone by half-time.","I’ll tell the ref you’re ready.","I’ve only put a euro on it."]
]);
guest("crew","Steward",29,3.65,7,0,[
 ["It’s just a bit of singing, Matt. Leave it.","Quite. I’ll take the long way round.","It’s a crime against the Maltese language.","You should hear what they sing when you leave.","Thank you. I’ve got my hands full."],
 ["Which gate are you parked by?","The main entrance. Why?","Why, has my car been booked as well?","You left it in the referee’s space.","Your lights are on. Give me the keys."]
]);
guest("crew","Ball attendant",74,2.5,9,1,[
 ["The spare’s gone over the wall.","I’ll put another one by the flag.","Try the lost property box. There’s a whistle in there too.","The ref wants to know why you know that.","Thanks. I’ll go and ask next door."],
 ["Can I have your club tie after the match?","Of course. I’ll get the lads to sign it.","Wait for the red. You’ll get the whole suit.","Can I have the shoes as well?","Brilliant. My dad’s your biggest fan."]
]);
guest("crew","Photographer",197,2.5,6,0,[
 ["Matt, could you move two feet to your left?","Sorry. I’ll duck.","Only if you promise to get my good side.","The tunnel faces the wrong way for that.","Lovely. I’ve got the whole back four now."],
 ["Want a print of last week’s match?","The team photo, please.","How much for the ref’s face when I clapped?","I’ll ask. He’s using it as evidence.","I’ll leave it with Nicky."]
]);
for(let i=0;i<3;i++){
 guest("opposition",["Away sub · 12","Away sub · 16","Away sub · 19"][i],10.35+i*1.7,4.65,[9,4,10][i],2,[
  ["Can I warm up here without you sticking a leg out?","Plenty of room. Mind the bottles.","I’d take the scenic route if I were you.","Coach! He’s measuring his run-up.","Cheers. I saw what happened last week."],
  ["They told me you’ve got a spare bib.","Take the yellow one by the cones.","Certainly. I’ve even got a spare manager.","Ours is coming over now.","Thanks, I’ll bring it back."],
  ["Is this where your bench ends?","Just past the medical bag.","It’s where your defence ends, apparently.","I’m a centre-half, you know.","Good. I’m on in a minute."]
 ],[12,16,19][i]);
 castList.at(-1)[5]="sit"
}
const shirtRoles=["Keeper","Right back","Left back","Centre back","Centre back","Holding mid","Winger","Midfielder","Striker","Playmaker","Winger"];
for(let away=0;away<2;away++)for(let no=1;no<=11;no++){
 const face=no===1?(away?13:11):[0,9,14,10,13,8,4,11,12][(no-2+4*away)%9];
 const role=no===1?["Who’s got my towel?","I’ll fetch it from the physio.","Check the net. All sorts getting through today.","You’re welcome to go in goal.","Cheers, leave it on the post."]:
 no<=5?["Was he level when he ran through?","Hard to tell from here.","In the same parish, certainly.","The assistant’s giving you a very long look.","I’ll hold the line a bit longer."]:
 no<=8?["Did you see the clip on my ankle?","I did. Need the physio?","Everyone saw it except the man invoicing us for the privilege.","He’s walking towards you, Matt.","Just a knock. Thanks."]:
 ["How close was that shot?","About a foot. Keep going.","A splendid effort. I believe it’s landed in Sicily.","I’ll aim for the bench next time.","Thought so. It dipped late."];
 const line=away?["Is that you giving me stick, Matt?","Just admiring your work, number "+no+".","I was speaking to your marker. First time you’ve been near him.","I’ll tell him you said that.","Fine. Just checking."]:
 ["Liam wants me closer to their "+(no<6?"nine":"six")+". Can you tell him I heard?","Leave it with me, number "+no+".","By all means. I’ll get you a table for two.","He says he wants you further away, though.","Cheers. I can’t hear a thing out there."];
 guest(away?"away":"home",no+" · "+shirtRoles[no-1],0,0,face,no===1?(away?5:4):1+away,[line,role],no);
 castList.at(-1)[5]="field"
}
exchanges[23].push(
 ["You said Inter scouts wear navy. That chap behind us is in navy. Shall I give him the team sheet?","That’s the bus driver, Nicky.","Absolutely. Tell him I’m available on a free.","He says you’ll still need a ticket.","Oh. Thank goodness. I gave him the travel list."],
 ["I’ve saved you the blue pen. I’ll use the black one.","Together we’ve nearly got an Inter shirt.","How do you manage in Turin with just the black one?","I leave the paper white, Matthew.","I know. That’s why I did it."],
 ["Shh. I’ve got the Juventus score on my phone.","Go on, then. Whisper it.","Another clean sheet? Have they turned the telly on?","Inter are playing tomorrow. I’ll ring you at full time.","I’ll show you. Don’t tell Liam."],
 ["Matt, be honest. Did you put an Inter sticker on my clipboard?","Guilty. I’ll peel it off.","That is a considerable upgrade, Nicholas.","I stuck it over your parking permit.","No, leave it. It’s holding the hinge together."]
);
exchanges[24].push(
 ["Their coach is shouting. You’re going to do absolutely nothing.","Right. I’ll check the subs.","What if I do absolutely nothing sarcastically?","Then I’ll have you do it on the bus.","Thanks. I need to hear the lads."],
 ["Look at me, Matt. No one leaves this bench if they start pushing.","I’ll keep the subs here. You take the captain.","I should at least chair the dispute.","You can chair it sitting down. Here.","Good. Pull our boys away and let the ref handle it."]
);
const callbacks={
 banter:["I did what you said. I emailed Inter about the friendly.","Nicky, that was a joke. Who replied?","And have they offered to buy Juventus yet?","They’ve offered to take you. I told them no returns.","Their secretary. He thinks we’re coming on Saturday."],
 yellow:["Matt, you’re on a yellow. I’ve already filled in half the report.","Leave it there, Nick. I’ll be good.","Pencil in a stirring defence of Internazionale.","Already did. I used the Juventus pen.","Good. I’d like to see the end of a game with you."],
 eight:["Eight nil, Matt. Can I put the pen away?","Go on, Nick. You’ve earned it.","Juventus would have shut up shop at one.","You should try that yourself.","You said that at six. I’ll keep it handy."],
 warning:["They’ve stopped listening to me. They’re watching you. What happens now?","I sit down. You run the team.","I sign a few autographs and retire gracefully.","You’re one word away from watching through the gate.","Right. I need you with me for the last few minutes."],
 final:["We’re eight up. You’re still trying to win an argument across the dugouts.","I’ll leave them to it, Liam.","It would be rather nice to win both.","Just the match, Matt. That’ll do.","Good. Help me keep everyone fit."]
};
function nextExchange(i){
 const options=exchanges[i],prev=g.turns[i];
 let key="";
 if(i===23)key=g.cards?"yellow":g.goals===8?"eight":prev!==undefined&&g.nickPrank?"banter":"";
 if(i===24)key=g.cards||g.ref>35||g.cool>0?"warning":g.goals===8?"final":"";
 if(key&&!g.quips["heard"+key]){
   g.quips["heard"+key]=true;
   return callbacks[key]
 }
 let n=prev===undefined?Math.floor(Math.random()*options.length):(prev+1+Math.floor(Math.random()*Math.max(1,options.length-1)))%options.length;
 g.turns[i]=n;
 return options[n]
}
