import test from "node:test";
import assert from "node:assert/strict";
import { answerQuestion } from "../src/features/chat/answers.js";
import { directChat, friendUrl, lineId } from "../src/features/contact/line.js";
import { directionsUrl, facebookPageName, facebookPageUrl, showroomAddress, showroomEmail } from "../src/lib/showroomContact.js";
import { href, showroomPhones } from "../src/lib/site.js";

test("showroom contact questions give the requested channel in each language", () => {
  for (const [lang, location, email, facebook, line, visit, both] of [
    ["en", "Showroom directions in Khon Kaen?", "Email address?", "What's the Facebook page?", "Your LINE ID?", "What are the opening hours?", "Email and directions please"],
    ["th", "โชว์รูมขอนแก่นอยู่ที่ไหน", "ที่อยู่อีเมลอะไร", "ขอเพจเฟซบุ๊ก", "ขอไลน์", "เปิดกี่โมง", "ขอเมลและแผนที่"],
  ]) {
    const ask = text => answerQuestion({lang, text});
    const links = reply => reply.links.map(link => link.href);
    const address = ask(location);
    assert.ok(address.text.includes(showroomAddress(lang)));
    assert.ok(links(address).includes(directionsUrl));
    assert.ok(!address.text.includes(showroomEmail));
    const contactEmail = ask(email);
    assert.ok(links(contactEmail).includes("mailto:" + showroomEmail));
    assert.ok(!links(contactEmail).includes(directionsUrl));
    const facebookReply = ask(facebook);
    assert.ok(facebookReply.text.includes(facebookPageName));
    const social = facebookReply.links.find(link => link.href === "https://www.facebook.com/profile.php?id=61584665499701");
    assert.equal(social?.label, lang === "th" ? "เปิดเพจ Facebook" : "Open Facebook page");
    const id = ask(line);
    assert.ok(id.text.includes(lineId));
    assert.ok(links(id).includes(directChat || friendUrl || href(lang, "contact") + "#showroom-line"));
    const hours = ask(visit);
    assert.ok(showroomPhones.every(phone => links(hours).includes("tel:" + phone.number)));
    assert.ok(!hours.text.includes(showroomEmail));
    const multiple = links(ask(both));
    assert.ok(multiple.includes("mailto:" + showroomEmail) && multiple.includes(directionsUrl));
  }
});

test("chat distinguishes headquarters, inventory and the contact pin in both languages", () => {
  for (const [lang, headOffice, stock, pickup, combined] of [
    ["th", "ที่อยู่สำนักงานใหญ่", "สินค้าของร้านอยู่ที่ไหน", "ไปรับของเองได้ไหม", "สำนักงานใหญ่และคลังสินค้าอยู่ที่ไหน"],
    ["en", "What is your headquarters address?", "Where is the stock located?", "Can I pick up my order?", "Where are your head office and warehouse?"],
  ]) {
    const ask = text => answerQuestion({ lang, text });
    const bangkok = lang === "th" ? "กรุงเทพฯ" : "Bangkok";
    const khonKaen = lang === "th" ? "ตัวเมืองขอนแก่น" : "Khon Kaen city";
    assert.ok(ask(headOffice).text.includes(bangkok));
    assert.ok(ask(stock).text.includes(khonKaen));
    assert.ok(ask(combined).text.includes(bangkok) && ask(combined).text.includes(khonKaen));
    const collect = ask(pickup);
    assert.ok(collect.text.includes(khonKaen));
    assert.match(collect.text, lang === "th" ? /ก่อนเดินทาง/ : /before travelling/);
    for (const question of [headOffice, stock, pickup, combined]) {
      assert.ok(!ask(question).links.some(link => link.href === directionsUrl));
    }
  }
});

test("online sales and regional delivery preserve the model and selected variant", () => {
  const productId = "combination-coffee-table";
  for (const [lang, buy, shipping] of [
    ["th", "สั่งซื้อรุ่นนี้ผ่านเพจได้ไหม", "ส่งของไปเชียงใหม่ไหม"],
    ["en", "How can I order this online?", "Do you ship this to Chiang Mai?"],
  ]) {
    const selection = answerQuestion({lang, text: "Combination Coffee Table small"}).context;
    assert.equal(selection.productId, productId);
    assert.ok(selection.variant);
    const ask = text => answerQuestion({ lang, text, context: selection });
    const sales = ask(buy), delivery = ask(shipping);
    assert.match(sales.text, lang === "th" ? /เว็บไซต์.*อีเมล/s : /website.*email/s);
    assert.match(sales.text, /Facebook/);
    assert.doesNotMatch(sales.text, /\bLINE\b/);
    assert.ok(sales.links.some(link => link.href === facebookPageUrl));
    assert.match(delivery.text, lang === "th" ? /จัดส่ง.*ภาคเหนือ.*อีสาน.*ยืนยันพื้นที่จัดส่งและค่าจัดส่ง/ : /ship.*northern and northeastern Thailand.*confirm delivery availability and the fee/);
    for (const result of [sales, delivery]) {
      const target = result.links.find(link => link.draft);
      const params = new URL(target.href, "https://example.test").searchParams;
      assert.equal(params.get("id"), productId);
      assert.equal(params.get("variant"), selection.variant);
    }
  }
});

test("regional service questions describe built-in design and installation; shipping checks the destination", () => {
  for (const [lang, fitting, shipping] of [
    ["th", ["รับติดตั้งบิวท์อินในภาคเหนือไหม", "พื้นที่ให้บริการครอบคลุมจังหวัดไหนบ้าง", "มีบริการบิวท์อินที่อุดรธานีไหม", "รับงานบิวท์อินที่ไหนบ้าง"], "ส่งอุดรธานีไหม"],
    ["en", ["Do you install built-ins in Northern Thailand?", "Do you serve the Northeast?", "Where do you offer custom built-in services?", "Can you do built-ins in Chiang Mai?"], "Do you ship to Udon Thani?"],
  ]) {
    for (const text of fitting) {
      const work = answerQuestion({lang, text});
      assert.match(work.text, lang === "th" ? /ออกแบบและติดตั้งบิวท์อิน.*ภาคเหนือ.*ภาคอีสาน/ : /design and install built-ins.*northern and northeastern Thailand \(Isan\)/);
      assert.doesNotMatch(work.text, /จัดส่ง|ขอนแก่น|delivery|Khon Kaen/);
      assert.equal(work.context.topic, "built-in");
    }
    const furniture = answerQuestion({lang, text: shipping});
    assert.match(furniture.text, lang === "th" ? /จากขอนแก่น.*ภาคเหนือ.*ภาคอีสาน/ : /from Khon Kaen.*northern and northeastern Thailand/);
    assert.match(furniture.text, lang === "th" ? /ยืนยันพื้นที่จัดส่งและค่าจัดส่ง/ : /confirm delivery availability and the fee/);
    assert.ok(furniture.links.some(link => link.href.includes("topic=delivery")));
  }
});
