/* cloud.js — login + progress saving with Supabase, using plain fetch (no library).
   Exposes window.CLOUD. Everything else in index.html only calls these functions. */
(function(){
  "use strict";
  var SKEY = "adam-sci-session";
  var sess = null;
  function cfg(){ return window.SB_CONFIG || {}; }
  function configured(){ var c=cfg(); return !!(c.url && c.anonKey) && !/YOUR_SUPABASE/.test(c.url + c.anonKey); }
  function base(){ return String(cfg().url).replace(/\/+$/,""); }
  function persist(){ try{ if(sess) localStorage.setItem(SKEY, JSON.stringify(sess)); else localStorage.removeItem(SKEY); }catch(e){} }
  function restore(){ try{ sess = JSON.parse(localStorage.getItem(SKEY)||"null"); }catch(e){ sess = null; } if(sess && !sess.uid) sess=null; return user(); }
  function user(){ return sess ? { uid: sess.uid, email: sess.email } : null; }
  function authErr(msg){ var e = new Error(msg||"Please sign in again."); e.auth = true; return e; }

  async function tokenCall(grant, body){
    var r = await fetch(base()+"/auth/v1/token?grant_type="+grant, {
      method:"POST", headers:{ "apikey":cfg().anonKey, "Content-Type":"application/json" }, body: JSON.stringify(body) });
    var j = {}; try{ j = await r.json(); }catch(e){}
    if(!r.ok){ var e = new Error(j.error_description || j.msg || j.message || ("Sign-in failed ("+r.status+")")); e.status = r.status; e.auth = (r.status>=400 && r.status<500); throw e; }
    return j;
  }
  function take(j){
    var u = j.user || {};
    sess = { access_token:j.access_token, refresh_token:j.refresh_token,
             expires_at: j.expires_at || (Math.floor(Date.now()/1000) + (j.expires_in||3600)),
             uid: u.id || (sess&&sess.uid), email: u.email || (sess&&sess.email) };
    persist();
  }
  async function signIn(email, password){
    var j = await tokenCall("password", { email: String(email||"").trim(), password: String(password||"") });
    take(j); return user();
  }
  async function token(){
    if(!sess) throw authErr();
    if(sess.expires_at - Math.floor(Date.now()/1000) > 60) return sess.access_token;
    try{ var j = await tokenCall("refresh_token", { refresh_token: sess.refresh_token }); take(j); return sess.access_token; }
    catch(e){ if(e.auth){ sess=null; persist(); throw authErr(); } throw e; }   // network error: keep session, try later
  }
  async function rest(path, opt){
    var t = await token();
    opt = opt || {}; opt.headers = Object.assign({ "apikey":cfg().anonKey, "Authorization":"Bearer "+t }, opt.headers||{});
    var r = await fetch(base()+"/rest/v1/"+path, opt);
    if(r.status===401 || r.status===403){ var e = new Error("Not allowed ("+r.status+")"); e.auth = (r.status===401); throw e; }
    if(!r.ok){ var tx=""; try{ tx = await r.text(); }catch(x){} throw new Error("Save error "+r.status+" "+tx.slice(0,120)); }
    return r;
  }
  async function pull(){
    var r = await rest("progress?select=json,updated_at&limit=1");
    var a = await r.json();
    if(!a || !a.length) return null;
    return { json: a[0].json, at: Date.parse(a[0].updated_at) || 0 };
  }
  async function push(json){
    if(!sess) throw authErr();
    var at = Date.now();
    await rest("progress?on_conflict=user_id", { method:"POST",
      headers:{ "Content-Type":"application/json", "Prefer":"resolution=merge-duplicates,return=minimal" },
      body: JSON.stringify({ user_id: sess.uid, json: json, updated_at: new Date(at).toISOString() }) });
    return at;
  }
  async function signOut(){
    var t = sess && sess.access_token;
    sess = null; persist();
    if(t){ try{ await fetch(base()+"/auth/v1/logout", { method:"POST", headers:{ "apikey":cfg().anonKey, "Authorization":"Bearer "+t } }); }catch(e){} }
  }
  window.CLOUD = { configured:configured, restore:restore, user:user, signIn:signIn, signOut:signOut, pull:pull, push:push };
})();
