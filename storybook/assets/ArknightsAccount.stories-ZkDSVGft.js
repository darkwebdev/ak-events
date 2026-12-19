var te=Object.defineProperty;var ne=(e,t,a)=>t in e?te(e,t,{enumerable:!0,configurable:!0,writable:!0,value:a}):e[t]=a;var $=(e,t,a)=>ne(e,typeof t!="symbol"?t+"":t,a);import{j as n}from"./jsx-runtime-B_Tt8sKH.js";import{r as f}from"./iframe-CQdZZK0Z.js";import{u as ae}from"./useNow-CsMu3Twv.js";import{f as re,a as oe}from"./dates-CioEEh1n.js";import"./preload-helper-C1FmrZbK.js";function _(e,t){const[a,i]=f.useState(()=>{try{const r=localStorage.getItem(e);return r?JSON.parse(r):t}catch{return t}});return f.useEffect(()=>{try{localStorage.setItem(e,JSON.stringify(a))}catch{}},[e,a]),[a,i]}const se="https://ak-account-api-705516204230.us-central1.run.app/graphql";class b extends Error{constructor(a,i,r){super(i);$(this,"kind");$(this,"status");this.name="AccountApiError",this.kind=a,this.status=r}}function ie(e){try{const t=JSON.parse(e);if(t&&typeof t=="object"&&"Code"in t)return{code:typeof t.Code=="number"?t.Code:Number(t.Code)||null,msg:typeof t.Msg=="string"?t.Msg:null}}catch{}return null}const ce=100400,le=/rate.?limit|too many|429/i;function de(){return typeof navigator<"u"&&navigator.onLine===!1}function F(e){return de()?{title:"You're offline.",hint:"Reconnect to the internet, then try again.",action:"retry",detail:e}:{title:"Can't reach the account server.",hint:"Check your internet connection and try again. If it still fails, the server may be down for a while.",action:"retry",detail:e}}function G(e,t){return e===429?{title:"Too many requests.",hint:"Wait a minute, then try again.",action:"retry",detail:t}:{title:`The account server isn't responding${e?` (error ${e})`:""}.`,hint:"It may be starting up or temporarily down. Wait a minute and try again.",action:"retry",detail:t}}function Q(e,t){if(le.test(t))return G(429,t);if(/Cannot query field|Unknown argument|must have a selection/i.test(t))return{title:"This page is out of date.",hint:"Reload the page to get the latest version of ak-events.",action:"reload",detail:t};const a=ie(t);return e==="sendCode"?(a==null?void 0:a.code)===ce||/email/i.test((a==null?void 0:a.msg)??"")?{title:"That email address wasn't accepted.",hint:"Check it for typos. Use the email your Yostar account is registered with.",action:null,detail:t}:{title:"Yostar didn't send the code.",hint:"Check the email address and try again in a minute.",action:"retry",detail:t}:e==="verifyCode"?{title:"That code didn't work.",hint:"Codes expire after a few minutes, and only the newest one works. Check your latest email, or send a new code.",action:"resend",detail:t}:/arkprts|verify fail|token|auth|login|session|expired|unauthori[sz]ed|forbidden/i.test(t)?{title:"The game didn't accept your saved login.",hint:"Log in again with a new email code. If that fails too, the game servers may be having trouble: try again later.",action:"reconnect",detail:t}:{title:"Couldn't load your account data.",hint:"Try again. If it keeps failing, log out and connect your account again.",action:"retry",detail:t}}function P(e,t){const a=(e==null?void 0:e.message)||String(e);return e instanceof b?e.kind==="network"?F(a):G(e.status,a):e instanceof TypeError&&/fetch|network|load failed/i.test(a)?F(a):Q(t,a)}function O(e,t){return Q(t,e||"No details from the server.")}const ue=se;async function N(e,t){var r,h;let a;try{a=await fetch(ue,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({query:e,variables:t})})}catch(d){throw new b("network",(d==null?void 0:d.message)||String(d))}let i;try{i=await a.json()}catch{throw new b("http",`HTTP ${a.status??"?"}: not a GraphQL response`,a.status)}if((r=i.errors)!=null&&r.length)throw new Error(((h=i.errors[0])==null?void 0:h.message)||"GraphQL request failed");if(a.ok===!1||!i.data)throw new b("http",`HTTP ${a.status??"?"}`,a.status);return i.data}async function he(e,t="en"){return(await N(`mutation SendAuthCode($email: String!, $server: String!) {
      sendAuthCode(email: $email, server: $server) {
        success
        message
      }
    }`,{email:e,server:t})).sendAuthCode}async function me(e,t,a="en"){return(await N(`mutation GetAuthToken($email: String!, $code: String!, $server: String!) {
      getAuthToken(email: $email, code: $code, server: $server) {
        success
        channelUid
        yostarToken
        server
        error
      }
    }`,{email:e,code:t,server:a})).getAuthToken}const D=`query FetchAccountData($channelUid: String!, $yostarToken: String!, $server: String!) {
      myStatus(channelUid: $channelUid, yostarToken: $yostarToken, server: $server) {
        nickName
        level
        uid
        avatarUrl
        sanity
        maxSanity
      }
      myInventory(channelUid: $channelUid, yostarToken: $yostarToken, server: $server) {
        orundum
        originitePrime
        headhuntingPermits
        tenHeadhuntingPermits
        bannerItems {
          itemId
          count
        }
        limitedPools {
          poolId
          pulls
          freeCharClaimed
        }
        sanityPotions {
          itemId
          sanity
          count
          expiresAt
        }
      }
      myRoster(channelUid: $channelUid, yostarToken: $yostarToken, server: $server) {
        charId
        potentialRank
      }
      myStages(channelUid: $channelUid, yostarToken: $yostarToken, server: $server) {
        stageId
        state
      }
    }`;function ye(e){return e.replace(/\n\s*sanity\n\s*maxSanity/,"").replace(/\n\s*sanityPotions \{[^}]*\}/,"").replace(/\n\s*myStages\([^)]*\) \{[^}]*\}/,"")}const ge=3;async function fe({channelUid:e,yostarToken:t,server:a}){var h,d,y,v,k,g,l,S,x,C,c,m;const i={channelUid:e,yostarToken:t,server:a};let r;try{r=await N(D,i)}catch(s){if(!/Cannot query field ['"](myStages|sanity|maxSanity|sanityPotions)['"]/.test(String(s==null?void 0:s.message)))throw s;r=await N(ye(D),i)}return{nickName:((h=r.myStatus)==null?void 0:h.nickName)??null,level:((d=r.myStatus)==null?void 0:d.level)??null,avatarUrl:((y=r.myStatus)==null?void 0:y.avatarUrl)??null,sanity:((v=r.myStatus)==null?void 0:v.sanity)??null,maxSanity:((k=r.myStatus)==null?void 0:k.maxSanity)??null,sanityPotions:(((g=r.myInventory)==null?void 0:g.sanityPotions)??[]).map(s=>({itemId:s.itemId,sanity:s.sanity,count:s.count,expiresAt:s.expiresAt??null})),threeStarStages:(r.myStages??[]).filter(s=>s.state>=ge).map(s=>s.stageId),orundum:((l=r.myInventory)==null?void 0:l.orundum)??0,originitePrime:((S=r.myInventory)==null?void 0:S.originitePrime)??0,headhuntingPermits:((x=r.myInventory)==null?void 0:x.headhuntingPermits)??0,tenHeadhuntingPermits:((C=r.myInventory)==null?void 0:C.tenHeadhuntingPermits)??0,bannerProgress:{items:Object.fromEntries((((c=r.myInventory)==null?void 0:c.bannerItems)??[]).map(s=>[s.itemId,s.count])),pools:Object.fromEntries((((m=r.myInventory)==null?void 0:m.limitedPools)??[]).map(s=>[s.poolId,{pulls:s.pulls,freeCharClaimed:s.freeCharClaimed}]))},roster:Object.fromEntries((r.myRoster??[]).filter(s=>s.charId).map(s=>[s.charId,s.potentialRank??0]))}}function ke({date:e}){const t=ae();return n.jsxs("time",{className:"ak-ark-account-updated",dateTime:e.toISOString(),title:oe(e),children:["Updated ",re(e,t)]})}const pe={retry:"Try again",reconnect:"Log in again",resend:"Send a new code",reload:"Reload page"};function ve({error:e,busy:t,onAction:a}){const{action:i}=e;return n.jsxs("div",{className:"ak-ark-account-error",role:"alert",children:[n.jsx("p",{className:"ak-ark-account-error-title",children:e.title}),n.jsx("p",{className:"ak-ark-account-error-hint",children:e.hint}),i&&n.jsx("button",{type:"button",className:"ak-button-secondary ak-ark-account-error-action",onClick:()=>a(i),disabled:t,children:pe[i]}),n.jsxs("details",{className:"ak-ark-account-error-details",children:[n.jsx("summary",{children:"Details"}),n.jsx("code",{children:e.detail})]})]})}function I({authState:e,setAuthState:t,onFetched:a,onLogout:i}){const r=!!e,[h,d]=f.useState("email"),[y,v]=f.useState(""),[k,g]=f.useState(""),[l,S]=_("ak-events-arknights-linked-account",null),[x,C]=_("ak-events-arknights-warning-hidden",!1),[c,m]=f.useState(!1),[s,p]=f.useState(null);function A(o,u){console.error(`[ArknightsAccount] ${u} failed:`,o.detail),p(o)}async function E(){p(null),m(!0);try{const o=await he(y);o.success?(g(""),d("code")):A(O(o.message,"sendCode"),"sendCode")}catch(o){A(P(o,"sendCode"),"sendCode")}finally{m(!1)}}function Z(o){o.preventDefault(),E()}async function R(){p(null),m(!0);try{const o=await me(y,k);if(o.success){const u={channelUid:o.channelUid,yostarToken:o.yostarToken,server:o.server};t(u),g(""),await U(u)}else A(O(o.error,"verifyCode"),"verifyCode")}catch(o){A(P(o,"verifyCode"),"verifyCode")}finally{m(!1)}}function X(o){o.preventDefault(),R()}function ee(){d("email"),g(""),p(null)}function L(){t(null),S(null),i==null||i(),d("email"),v(""),p(null)}async function U(o){p(null),m(!0);try{const u=await fe(o);S({nickName:u.nickName,level:u.level,avatarUrl:u.avatarUrl,fetchedAt:new Date().toISOString()}),a(u)}catch(u){A(P(u,"fetch"),"fetch")}finally{m(!1)}}return n.jsxs("div",{className:"ak-aside ak-arknights-account",children:[n.jsx("h3",{className:"ak-aside-title",children:"Arknights Account"}),!r&&h==="email"&&n.jsxs("form",{className:"ak-ark-account-form",onSubmit:Z,children:[!x&&n.jsxs("div",{className:"ak-ark-account-warning",children:[n.jsx("button",{type:"button",className:"ak-ark-account-warning-close",onClick:()=>C(!0),"aria-label":"Hide this warning",title:"Hide",children:n.jsxs("svg",{viewBox:"0 0 24 24",fill:"none",stroke:"currentColor",strokeWidth:"2",children:[n.jsx("line",{x1:"6",y1:"6",x2:"18",y2:"18",strokeLinecap:"round"}),n.jsx("line",{x1:"18",y1:"6",x2:"6",y2:"18",strokeLinecap:"round"})]})}),n.jsx("p",{children:"This is not an official Yostar or Hypergryph service. Your login goes through an unofficial third-party server, which receives access to your account. Logging in through third-party tools may break the game's terms of service and can put your account at risk. Use it at your own risk."}),n.jsx("p",{children:"Connecting, and every data refresh after that, logs you out of the Arknights game."})]}),n.jsx("input",{type:"email",className:"ak-text-input",placeholder:"Email",value:y,onChange:o=>v(o.target.value),required:!0,disabled:c}),n.jsx("button",{type:"submit",className:"ak-button",disabled:c||!y,children:c?"Sending…":"Send code"})]}),!r&&h==="code"&&n.jsxs("form",{className:"ak-ark-account-form",onSubmit:X,children:[n.jsxs("p",{className:"ak-ark-account-hint",children:["Enter the code sent to ",y]}),n.jsx("input",{type:"text",inputMode:"numeric",className:"ak-text-input",placeholder:"Code",value:k,onChange:o=>g(o.target.value),required:!0,disabled:c}),n.jsxs("div",{className:"ak-ark-account-actions",children:[n.jsx("button",{type:"submit",className:"ak-button",disabled:c||!k,children:c?"Verifying…":"Verify"}),n.jsx("button",{type:"button",className:"ak-button-secondary",onClick:ee,disabled:c,children:"Cancel"})]})]}),r&&n.jsxs("div",{className:"ak-ark-account-connected",children:[l&&n.jsxs("p",{className:"ak-ark-account-hint ak-ark-account-linked",children:[l.avatarUrl&&n.jsx("img",{className:"ak-ark-account-avatar",src:l.avatarUrl,alt:"",width:28,height:28}),"Linked: ",l.nickName," (Lv. ",l.level,")",n.jsx("button",{type:"button",className:"ak-ark-account-logout",onClick:L,disabled:c,"aria-label":"Log out of Arknights account",title:"Log out",children:n.jsxs("svg",{viewBox:"0 0 24 24",fill:"none",stroke:"currentColor",strokeWidth:"2",children:[n.jsx("path",{d:"M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4",strokeLinecap:"round"}),n.jsx("polyline",{points:"16 17 21 12 16 7",strokeLinecap:"round",strokeLinejoin:"round"}),n.jsx("line",{x1:"21",y1:"12",x2:"9",y2:"12",strokeLinecap:"round"})]})})]}),n.jsxs("div",{className:"ak-ark-account-actions",children:[n.jsx("button",{type:"button",className:"ak-button",onClick:()=>U(e),disabled:c,children:c?"Fetching…":"Refresh data"}),(l==null?void 0:l.fetchedAt)&&n.jsx(ke,{date:new Date(l.fetchedAt)})]})]}),s&&n.jsx(ve,{error:s,busy:c,onAction:o=>{o==="reload"?window.location.reload():o==="reconnect"?L():o==="resend"?E():r?U(e):h==="email"?E():R()}})]})}const Ne={title:"Components/ArknightsAccount",component:I},z={channelUid:"demo-uid",yostarToken:"demo-token",server:"en"},Se=`<svg xmlns='http://www.w3.org/2000/svg' width='28' height='28'>
  <rect width='28' height='28' rx='4' fill='%23564fd1'/>
  <text x='14' y='19' font-family='Arial' font-size='14' fill='white' text-anchor='middle'>D</text>
</svg>`,Ae=`data:image/svg+xml;utf8,${encodeURIComponent(Se)}`,w={render:()=>n.jsx(I,{authState:null,setAuthState:()=>{},onFetched:()=>{}}),decorators:[e=>(localStorage.removeItem("ak-events-arknights-linked-account"),n.jsx(e,{}))]},T={render:()=>n.jsx(I,{authState:z,setAuthState:()=>{},onFetched:()=>{}}),decorators:[e=>(localStorage.removeItem("ak-events-arknights-linked-account"),n.jsx(e,{}))]},j={render:()=>n.jsx(I,{authState:z,setAuthState:()=>{},onFetched:()=>{}}),decorators:[e=>(localStorage.setItem("ak-events-arknights-linked-account",JSON.stringify({nickName:"Doctor",level:120,avatarUrl:Ae,fetchedAt:"2026-09-28T14:05:00.000Z"})),n.jsx(e,{}))]};var H,q,V;w.parameters={...w.parameters,docs:{...(H=w.parameters)==null?void 0:H.docs,source:{originalSource:`{
  render: () => <ArknightsAccount authState={null} setAuthState={() => {}} onFetched={() => {}} />,
  decorators: [(Story: React.ComponentType) => {
    localStorage.removeItem('ak-events-arknights-linked-account');
    return <Story />;
  }]
}`,...(V=(q=w.parameters)==null?void 0:q.docs)==null?void 0:V.source}}};var Y,W,J;T.parameters={...T.parameters,docs:{...(Y=T.parameters)==null?void 0:Y.docs,source:{originalSource:`{
  render: () => <ArknightsAccount authState={FAKE_AUTH} setAuthState={() => {}} onFetched={() => {}} />,
  decorators: [(Story: React.ComponentType) => {
    localStorage.removeItem('ak-events-arknights-linked-account');
    return <Story />;
  }]
}`,...(J=(W=T.parameters)==null?void 0:W.docs)==null?void 0:J.source}}};var K,M,B;j.parameters={...j.parameters,docs:{...(K=j.parameters)==null?void 0:K.docs,source:{originalSource:`{
  render: () => <ArknightsAccount authState={FAKE_AUTH} setAuthState={() => {}} onFetched={() => {}} />,
  decorators: [(Story: React.ComponentType) => {
    localStorage.setItem('ak-events-arknights-linked-account', JSON.stringify({
      nickName: 'Doctor',
      level: 120,
      avatarUrl: FAKE_AVATAR,
      fetchedAt: '2026-09-28T14:05:00.000Z'
    }));
    return <Story />;
  }]
}`,...(B=(M=j.parameters)==null?void 0:M.docs)==null?void 0:B.source}}};const Ie=["Disconnected","Connected","ConnectedWithAccount"];export{T as Connected,j as ConnectedWithAccount,w as Disconnected,Ie as __namedExportsOrder,Ne as default};
