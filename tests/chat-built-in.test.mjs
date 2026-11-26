import assert from "node:assert/strict";
import test from "node:test";
import {answerBuiltIn} from "../src/features/chat/builtIn.js";
import {answerQuestion} from "../src/features/chat/answers.js";
import {listenForEnquiry, stageEnquiry} from "../src/features/chat/handoff.js";
import {contactChannels} from "../src/features/contact/channels.js";
import {answerTurn} from "../src/features/chat/conversation.js";
import builtin from "../src/features/showroom/rooms/builtin.json" with {type:"json"};

function ask(lang, text, previous) {
  return answerBuiltIn({lang, text, context:previous?.context});
}

test("Thai kitchen brief retains all supplied facts across a follow-up", () => {
  const first = ask("th", "ทำตู้ครัวที่ชุมแพ งบ 80,000 บาท");
  assert.match(first.text, /กว้างประมาณกี่เมตร/);
  const complete = ask("th", "๓ เมตร", first);
  const link = complete.links[0];
  assert.deepEqual(link.brief, {room:"ตู้ครัว", district:"ชุมแพ", budget:"80,000 บาท", dimensions:"3 เมตร"});
  assert.equal(link.href, "/contact/?topic=built-in#consultation");
  assert.equal(link.label, "เตรียมอีเมล");
  assert.match(complete.text, /ก่อนส่งอีเมล/);
  assert.doesNotMatch(complete.text, /LINE/);
  assert.doesNotMatch(complete.text, /[?]/);
});

test("English quantity, budget range, independent corrections, and optional skipping", () => {
  const project = ask("en", "I need kitchen cabinets in Chum Phae with a budget of 50–80k");
  const corrected = ask("en", "Actually Ban Phai", project);
  const amount = ask("en", "3.25", corrected);
  assert.match(amount.text, /What unit/);
  const complete = ask("en", "m", amount);
  assert.deepEqual(complete.links[0].brief, {room:"Kitchen cabinets", district:"Ban Phai", budget:"50–80k", dimensions:"3.25 m"});
  assert.equal(complete.links[0].href, "/en/contact/?topic=built-in#consultation");
  assert.equal(complete.links[0].label, "Prepare email");
  const projectOnly = ask("en", "Wardrobe in Nam Phong");
  const noDimensions = ask("en", "Skip for now", projectOnly);
  const noBudget = ask("en", "Not sure", noDimensions);
  assert.deepEqual(noBudget.links[0].brief, {room:"Wardrobe", district:"Nam Phong"});
  assert.doesNotMatch(noBudget.text, /[?]/);
});

test("built-in planning starts inside chat and its choices return published design cards", () => {
  for (const [lang, plan, greeting, tv, cabinets, shelves, dividers, prefix, i] of [
    ["th", "ปรึกษางานบิวท์อิน", "สวัสดี", "ผนังทีวี", "ตู้เก็บของ", "ชั้นโชว์", "ฉากกั้นห้อง", "", 1],
    ["en", "Plan built-ins", "Hello", "TV walls", "Storage cabinets", "Display shelves", "Room dividers", "/en", 0],
  ]) {
    const photos = builtin.map(({photoNumber,label,caption}, index) => ({
      name:label[i], description:caption[i], photoNumber, href:prefix + "/projects/?study=builtin&photo=" + photoNumber,
      image:"/assets/previews/rooms/builtin/" + String(index + 1).padStart(2, "0") + "-384.webp",
    }));
    const options = {studyIds:["builtin"], builtInPhotos:photos};
    for (const text of [greeting, "xyz12345"]) {
      const reply = answerQuestion({lang, text, ...options});
      assert.deepEqual(reply.links.find(link => link.label === plan), {label:plan, question:plan});
    }
    const prompt = answerTurn(lang, {question:plan}, options).reply;
    assert.deepEqual(prompt.links, [tv, cabinets, shelves, dividers].map(label => ({label, question:label})));
    assert.equal(prompt.designs, undefined);
    for (const choice of prompt.links) {
      const picked = answerTurn(lang, {question:choice.question, before:prompt.context}, options).reply;
      assert.ok(picked.designs.length >= 1 && picked.designs.length <= 3);
      for (const photo of picked.designs) assert.ok(photos.includes(photo));
      if (choice.question === tv) assert.deepEqual(picked.designs, [photos[0]]);
      assert.ok(picked.links.some(link => link.draft && link.brief.room));
    }
  }
});

test("CMS galleries offer only matching categories and preserve edited photo numbers and URLs", () => {
  const photo = {name:"Family nook", description:"Open timber shelves for books.", photoNumber:91, image:"/cms-media/upload.webp", href:"/en/projects/?study=builtin&photo=91"};
  const single = {studyIds:["builtin"], builtInPhotos:[photo]};
  const turn = (question, before, options = single) => answerTurn("en", {question, before}, options).reply;
  const start = turn("Plan built-ins");
  assert.deepEqual(start.links, [{label:"Display shelves", question:"Display shelves"}]);
  const choice = turn(start.links[0].question, start.context);
  assert.deepEqual(choice.designs, [photo]);
  const originals = [84, 31, 97, 12].map(number => ({
    ...photo, name:"Display shelves " + number, photoNumber:number,
    href:"/en/projects/?study=builtin&photo=" + number,
  }));
  const reordered = {...single, builtInPhotos:[photo, ...originals]};
  assert.deepEqual(turn("Display shelves", start.context, reordered).designs, originals.slice(0, 3));
  const withFacts = turn("Show built-in shelves in Ban Phai, 3 m wide, budget 60,000 baht", start.context);
  assert.equal(withFacts.context.brief.district, "Ban Phai");
  assert.equal(withFacts.context.brief.budget, "60,000 baht");
  assert.match(withFacts.context.brief.dimensions, /3 m/);
  for (const options of [{...single, studyIds:["living"]}, {...single, studyIds:[]}, {...single, builtInPhotos:[]}]) {
    const empty = turn("Plan built-ins", undefined, options);
    assert.ok(!empty.links.some(link => link.label === "Display shelves"));
    assert.ok(!turn("Display shelves", empty.context, options).designs?.length);
    const measure = turn(empty.links[0].question, empty.context, options);
    assert.match(measure.text, /Measure the wall/);
  }
  const custom = {...single, builtInPhotos:[{...photo, name:"Clay alcove", description:"Curved plaster in a narrow hall."}]};
  const general = turn("Plan built-ins", undefined, custom);
  assert.equal(general.links[0].label, "Browse design photos");
  assert.deepEqual(turn(general.links[0].question, general.context, custom).designs, custom.builtInPhotos);
});

test("email preparation needs a usable email channel and a local enquiry form", () => {
  const contacts = contactChannels("en");
  const emailOnly = contacts.filter(c => c.type === "email");
  const noEmail = contacts.filter(c => c.type !== "email");
  const externalForm = contacts.map(c => c.type === "enquiry" ? {...c, url:"https://example.com/enquire"} : c);
  for (const channels of [emailOnly, noEmail, externalForm]) {
    const reply = answerQuestion({lang:"en", text:"I need kitchen cabinets", contacts:channels});
    assert.ok(reply.links.some(link => link.href === "/en/projects/?study=builtin"));
    assert.ok(!reply.links.some(link => /prepare|send.*LINE/i.test(link.label)));
    for (const link of reply.links) {
      if (link.brief) assert.ok(link.draft && link.href.startsWith("/en/contact/"));
    }
  }
  const emailFormOnly = contacts.filter(c => c.type === "email" || c.type === "enquiry");
  const result = answerQuestion({lang:"en", text:"Kitchen cabinets", contacts:emailFormOnly});
  assert.ok(result.links.some(link => link.label === "Prepare email" && link.draft && link.brief.room === "Kitchen cabinets"));
});

test("Thai phrases retain measurements, budgets and the requested finish", () => {
  const response = ask("th", "ตู้เสื้อผ้าสีขาว ห้องนอนที่บ้านไผ่ สามเมตร งบห้าหมื่นบาท");
  assert.equal(response.context.brief.dimensions, "สามเมตร");
  assert.equal(response.context.brief.budget, "ห้าหมื่นบาท");
  assert.match(response.links[0].brief.details, /สีขาว/);
  assert.equal(response.context.brief.room, "ห้องนอน · ตู้เสื้อผ้า");
  const switched = ask("en", "budget of 60,000 baht", response);
  assert.equal(switched.context.brief.room, "Bedroom · Wardrobe");
  assert.equal(switched.context.brief.district, "Ban Phai");
  assert.equal(switched.context.brief.budget, "60,000 baht");
});

test("Thai and English follow-ups reach the showroom with the corrected brief", () => {
  for (const [lang, start, unit, fixBudget, fixSize, contact, finalSize] of [
    ["th", "ทำตู้ครัวชุมแพ งบ 80,000 บาท", "เมตร", "เปลี่ยนงบเป็น 85,000", "เปลี่ยนขนาดเป็น 4 เมตร", "ติดต่อโชว์รูม", "4 เมตร"],
    ["en", "Kitchen cabinets in Chum Phae, budget 80,000", "metres", "Change budget to 85,000", "Actually it is 4 m", "Contact the showroom", "4 m"],
  ]) {
    let context;
    for (const text of [start, "3", unit, fixBudget, fixSize]) {
      const reply = answerQuestion({lang, text, context});
      context = reply.context;
      if (text === unit) assert.equal(context.brief.dimensions, "3 " + unit);
    }
    const reply = answerQuestion({lang, text:contact, context});
    const handoff = reply.links.find(link => link.brief);
    assert.equal(handoff.brief.budget, "85,000");
    assert.equal(handoff.brief.dimensions, finalSize);
  }
  const thai = ask("th", "ตู้ครัวชุมแพ");
  assert.deepEqual(ask("th", "ไม่แน่ใจ", thai).context.skipped, ["dimensions"]);
});

test("generic questions do not start a brief or fabricate district and pricing", () => {
  assert.equal(ask("en", "How wide is the sofa?"), null);
  const project = ask("th", "ทำตู้ครัวสีชมพู");
  assert.equal(project.context.brief.district, undefined);
  const quote = ask("th", "ราคาเท่าไหร่?", project);
  assert.equal(quote.context.brief.district, undefined);
  assert.match(quote.text, /โชว์รูมจะประเมินราคา/);
  assert.equal(quote.links[0].brief.details.includes("ราคาเท่าไหร่?"), true);
});

test("handoff stays out of the URL, is scoped to the destination and consumed once", () => {
  const windowBefore = globalThis.window;
  const storageBefore = Object.getOwnPropertyDescriptor(globalThis, "sessionStorage");
  const win = new EventTarget();
  win.location = new URL("https://example.com/en/");
  globalThis.window = win;
  const data = new Map();
  Object.defineProperty(globalThis, "sessionStorage", {configurable:true, value:{
    setItem:(key, value) => data.set(key,value), getItem:key => data.get(key), removeItem:key => data.delete(key),
  }});
  const received = [];
  const brief = {room:"Kitchen cabinets", district:"Ban Phai", dimensions:"3 m"};
  const destination = "/en/contact/?topic=built-in#consultation";
  try {
    stageEnquiry("https://example.net/en/contact/?topic=built-in", "", brief);
    assert.equal(data.size, 0);
    stageEnquiry(destination, "", brief);
    const stop = listenForEnquiry("topic=built-in", entry => received.push(entry));
    assert.equal(received.length, 0);
    stop();
    win.location = new URL(destination, win.location);
    assert.equal(win.location.search, "?topic=built-in");
    listenForEnquiry("topic=built-in", entry => received.push(entry))();
    listenForEnquiry("topic=built-in", entry => received.push(entry))();
    assert.deepEqual(received, [{question:"", brief}]);
    assert.equal(data.size, 0);
  } finally {
    if (windowBefore) globalThis.window = windowBefore;
    else delete globalThis.window;
    if (storageBefore) Object.defineProperty(globalThis, "sessionStorage", storageBefore);
    else delete globalThis.sessionStorage;
  }
});

test("regional project locations retain the supplied district and province without assuming Khon Kaen", () => {
  for (const [lang, text, place] of [
    ["en", "I need a wardrobe in Mueang Chiang Mai", "Mueang Chiang Mai"],
    ["th", "ทำตู้ครัวที่อำเภอเมือง จ.เชียงใหม่", "เมือง จ.เชียงใหม่"],
    ["en", "I need a wardrobe in Mueang Udon Thani", "Mueang Udon Thani"],
    ["th", "ทำตู้ครัวที่อำเภอเมืองอุดรธานี", "เมืองอุดรธานี"],
  ]) {
    const result = ask(lang, text);
    assert.equal(result.context.brief.district, place);
    assert.equal(result.links.find(link => link.brief).brief.district, place);
  }
  const start = ask("en", "I need a wardrobe");
  assert.match(start.text, /Which district and province/);
  const ambiguous = ask("en", "Mueang", start);
  assert.equal(ambiguous.context.brief.district, undefined);
  assert.equal(ask("en", "Hang Dong, Chiang Mai", ambiguous).context.brief.district, "Hang Dong, Chiang Mai");
});
