import { DB } from "./db";

(function seed(){
    if (localStorage.getItem("kg_seed_v1")) return;

    DB.set("kg_users", [
        { id:"u1", email:"farmer@demo.app", password:"123456", role:"farmer" },
        { id:"u2", email:"provider@demo.app", password:"123456", role:"provider" },
        { id:"u3", email:"buyer@demo.app", password:"123456", role:"buyer" },
    ]);

    DB.set("kg_fields", [
        { id:"f1", farmerId:"u1", name:"แปลงข้าวโพด #1", area:8.5, crop:"ข้าวโพด", status:"PENDING", biomass:540, province:"นครราชสีมา" },
        { id:"f2", farmerId:"u1", name:"สวนยูคาลิปตัส #2", area:5.2, crop:"ยูคาลิปตัส", status:"LISTED", biomass:320, province:"ชัยภูมิ" },
        { id:"f3", farmerId:"u1", name:"นาข้าว #3", area:12.0, crop:"ฟางข้าว", status:"LISTED", biomass:700, province:"อุดรธานี" },
    ]);

    DB.set("kg_jobs", [
        { id:"j1", fieldId:"f2", farmerId:"u1", buyerId:"u3", status:"AGREED", title:"ขนย้ายยูคา 320kg", location:"ชัยภูมิ", reward:4200, updatedAt:Date.now()-86400000*4 },
        { id:"j2", fieldId:"f3", farmerId:"u1", buyerId:"u3", status:"AGREED", title:"อัดฟาง + ขนส่ง 700kg", location:"อุดรธานี", reward:8200, updatedAt:Date.now()-86400000*2 },
    ]);

    DB.set("kg_chats", [
        { id:"c1", members:["u1","u2"], messages:[
                { from:"u2", text:"สวัสดีครับ สนใจรับงานที่ชัยภูมิครับ", ts:Date.now()-3600_000*23 },
                { from:"u1", text:"ได้เลยครับ เดี๋ยวผมส่งรายละเอียดให้", ts:Date.now()-3600_000*22 },
            ]},
    ]);

    DB.set("kg_notifications", [
        { id:"n1", userId:"u1", text:"ผู้รับซื้อเสนอราคาสำหรับแปลง #2", ts:Date.now()-3600_000*12 },
        { id:"n2", userId:"u2", text:"มีงานใหม่ในพื้นที่ของคุณ (อุดรธานี)", ts:Date.now()-3600_000*5 },
        { id:"n3", userId:"u3", text:"เกษตรกรตอบกลับข้อเสนอของคุณแล้ว", ts:Date.now()-3600_000*2 },
    ]);

    localStorage.setItem("kg_seed_v1","1");
})();