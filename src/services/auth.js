import { DB } from "./db";

export const Auth = {
    current(){ return DB.get("kg_auth", null); },
    login(email, password){
        const users = DB.get("kg_users", []);
        const found = users.find(u => u.email===email && u.password===password);
        if(!found) throw new Error("อีเมลหรือรหัสผ่านไม่ถูกต้อง");
        DB.set("kg_auth", { id: found.id, email: found.email, role: found.role });
        return found;
    },
    register({email, password, role}){
        const users = DB.get("kg_users", []);
        if (users.some(u=>u.email===email)) throw new Error("อีเมลนี้ถูกใช้งานแล้ว");
        const uid = "u"+(users.length+1);
        const user = { id: uid, email, password, role };
        users.push(user); DB.set("kg_users", users);
        DB.set("kg_auth", { id: uid, email, role });
        return user;
    },
    logout(){ localStorage.removeItem("kg_auth"); },
};