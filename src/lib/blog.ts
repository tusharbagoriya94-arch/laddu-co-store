// LADDU.CO blog. Posts are plain data so the pages, the sitemap and the structured data all read one list.
// Content rules (Tushar): no price, no size, no "recipe", no "prasad" claim, no 1961, no "Mandphiya",
// no "haath se bana". Legends are told as maanyata / lok-katha. Timings can change, so they say so.

export type Block =
  | { t: "p"; text: string }
  | { t: "h2"; text: string }
  | { t: "ul"; items: string[] }
  | { t: "ol"; items: string[] }
  | { t: "note"; text: string };

export type Post = {
  slug: string;
  title: string;
  description: string;
  keyword: string;
  date: string; // ISO date, publish day
  readMins: number;
  intro: string;
  body: Block[];
  faq: { q: string; a: string }[];
  related: string[];
};

export const SITE = "https://ladduco.in";

export const POSTS: Post[] = [
  {
    slug: "sanwariya-seth-ke-laddu-mathri-online-kaise-mangwayein",
    title: "Sanwariya Seth ke laddu aur mathri online kaise mangwayein",
    description:
      "Seth ji ke laddu aur mathri ghar baithe order karne ka aasaan tareeka: 4 steps, payment, dispatch, tracking aur delivery ki poori jaankari.",
    keyword: "Sanwariya Seth laddu online",
    date: "2026-12-17",
    readMins: 4,
    intro:
      "Sanwariya Ji ke laddu aur mathri ki yaad ghar se door rehne waalon ko sabse zyada aati hai. Ab line mein lage bina, apne shehar mein baithe order kar sakte hain. Yahan poora tareeka hai, shuru se delivery tak.",
    body: [
      { t: "h2", text: "Pehle ek zaroori baat" },
      {
        t: "p",
        text:
          "LADDU.CO ek independent brand hai. Hum kisi mandir ka prasad nahi bechte aur Shri Sanwaliyaji Mandir Mandal se juda nahi hain. Hamare laddu aur mathri alag brand ki mithai hain, jo Sanwariya Ji ke swaad se prerit hain.",
      },
      { t: "h2", text: "Order karne ke 4 steps" },
      {
        t: "ol",
        items: [
          "ladduco.in kholiye aur Products mein se laddu, mathri, combo ya Do Combo chuniye.",
          "Cart mein jaakar quantity dekh lijiye aur Checkout dabaiye.",
          "Apna naam, mobile number, email aur poora pata bhariye. Delivery charge, agar lagta hai, payment se pehle dikh jaata hai.",
          "Online pay kijiye. Payment hote hi aapko order confirmation email milta hai.",
        ],
      },
      { t: "h2", text: "Payment ke baad kya hota hai" },
      {
        t: "ul",
        items: [
          "Order taaza pack karke 1 se 2 working days mein dispatch hota hai.",
          "Dispatch hone par tracking number aapke email par aata hai.",
          "Delivery aam taur par dispatch ke 2 se 5 working days mein hoti hai, PIN code ke hisaab se.",
          "Delivery poore India mein hoti hai, chahe aap Jaipur mein ho ya Bengaluru mein.",
        ],
      },
      { t: "h2", text: "Cancel karna ho ya kuch kharab mile" },
      {
        t: "p",
        text:
          "Dispatch se pehle cancel karna ho toh order confirmation email par reply kijiye, poora refund milta hai. Delivery ke baad koi item toota, kam ya galat mile toh 24 ghante ke andar photo ya unboxing video ke saath usi email par reply kijiye. Hum replacement bhejenge ya refund denge, jo aap chahein.",
      },
      { t: "h2", text: "Pack par kya likha hota hai" },
      {
        t: "p",
        text:
          "Har pack professional, hygienic unit mein taiyaar hota hai aur us par batch details, manufacturing aur best-before dates, ingredients, allergens aur nutrition values likhi hoti hain. Aap khud padh kar jaan sakte hain ki kya kha rahe hain.",
      },
    ],
    faq: [
      {
        q: "Kya LADDU.CO Sanwariya Ji mandir ka prasad hai?",
        a: "Nahi. LADDU.CO ek independent brand hai aur Shri Sanwaliyaji Mandir Mandal se juda nahi hai.",
      },
      { q: "Kya delivery poore India mein hoti hai?", a: "Haan, delivery poore India mein hoti hai." },
      { q: "Order kitne din mein pahunchta hai?", a: "Dispatch 1 se 2 working days mein, aur dispatch ke baad aam taur par 2 se 5 working days mein delivery." },
    ],
    related: ["laddu-ya-mathri-gift-ya-combo-kaunsa-chunein", "mithai-gift-bhejne-ke-5-tareeke"],
  },
  {
    slug: "sanwariya-ji-yatra-guide-5-baatein",
    title: "Sanwariya Ji yatra guide: jaane se pehle ye 5 baatein jaan lijiye",
    description:
      "Sanwariya Seth mandir kaise pahunchein, darshan ka samay, bheed kab hoti hai aur ghar baithe live darshan kaise karein. Yatra se pehle ki practical jaankari.",
    keyword: "Sanwariya Seth mandir yatra guide",
    date: "2026-12-17",
    readMins: 5,
    intro:
      "Sanwariya Ji jaana ho toh thodi taiyaari yatra ko aasaan bana deti hai. Ye 5 baatein pehli baar jaane waale bhi kaam ki paayenge.",
    body: [
      { t: "h2", text: "1. Kaise pahunchein" },
      {
        t: "p",
        text:
          "Sanwariya Ji Chittorgarh se lagbhag 40 km door, Chittorgarh–Udaipur highway ke paas hai. Sabse paas ka railway station Chittorgarh hai aur sabse paas ka airport Udaipur (Dabok) hai. Station ya airport se taxi ya bus lekar aaram se pahunch sakte hain.",
      },
      { t: "h2", text: "2. Darshan ka samay" },
      {
        t: "p",
        text:
          "Aam taur par darshan subah 5:30 se dopahar 12:00 baje tak aur dopahar 2:30 se raat 11:00 baje tak hote hain. Mangla aarti subah 5:30 baje hoti hai.",
      },
      { t: "note", text: "Tyoharon par samay badal sakta hai. Nikalne se pehle Shri Sanwaliyaji Mandir Mandal ki jaankari ek baar dekh lijiye." },
      { t: "h2", text: "3. Bheed kab hoti hai" },
      {
        t: "p",
        text:
          "Har mahine amavasya par mela lagta hai aur tab sabse zyada bheed hoti hai. Shaanti se darshan karna ho toh amavasya ke din chhodkar plan kijiye.",
      },
      { t: "h2", text: "4. Darshan par koi entry fees nahi" },
      {
        t: "p",
        text:
          "Darshan ke liye koi entry fees nahi hai.",
      },
      { t: "h2", text: "5. Ghar baithe live darshan" },
      {
        t: "p",
        text:
          "Jo is baar nahi ja paa rahe, woh Shri Sanwaliya Seth Mandir Mandal ke YouTube channel par live darshan kar sakte hain. Ghar se door rehne waale bhi isi tarah Seth ji se jude rehte hain.",
      },
      { t: "h2", text: "Is baar nahi ja paa rahe?" },
      {
        t: "p",
        text:
          "Jo log yatra par nahi ja paate, unke liye LADDU.CO Seth ji ke laddu aur mathri ghar tak pahunchata hai. Dhyan rahe, hum mandir ka prasad nahi hain, ek independent mithai brand hain.",
      },
    ],
    faq: [
      { q: "Chittorgarh se Sanwariya Ji kitni door hai?", a: "Lagbhag 40 km, Chittorgarh–Udaipur highway ke paas." },
      { q: "Sabse paas ka airport kaunsa hai?", a: "Udaipur (Dabok)." },
      { q: "Bheed kab sabse zyada hoti hai?", a: "Har mahine amavasya ke mele par." },
    ],
    related: ["sanwariya-seth-ji-ki-katha-teen-dhaam", "sanwariya-seth-ke-laddu-mathri-online-kaise-mangwayein"],
  },
  {
    slug: "laddu-ya-mathri-gift-ya-combo-kaunsa-chunein",
    title: "Laddu ya mathri? Gift ya combo, kaunsa kab chunein",
    description:
      "Laddu, mathri, combo aur Do Combo mein kya fark hai aur kab kaunsa chunein: khud ke liye, parivaar ke liye ya gift ke liye.",
    keyword: "laddu mathri combo",
    date: "2026-12-17",
    readMins: 3,
    intro:
      "Seth ji ke do hi hero hain: laddu aur mathri. Phir bhi order karte waqt sawaal aata hai ki kya lein. Ye chhota guide aapka kaam aasaan kar dega.",
    body: [
      { t: "h2", text: "Laddu: ek bite mein meetha swaad" },
      {
        t: "p",
        text:
          "Dheemi aanch par bhuna, ghee mein bandha laddu, upar se chamakti shakkar. Chai ke saath ya khaane ke baad meethe ki tarah, har waqt achha lagta hai.",
      },
      { t: "h2", text: "Mathri: khasta aur elaichi ki khushboo" },
      {
        t: "p",
        text:
          "Ye meethi mathri hai, namkeen nahi. Elaichi wali, khasta aur ghee mein tali hui. Shaam ki chai ya safar ke liye achhi saathi.",
      },
      { t: "h2", text: "Kaunsa kab chunein" },
      {
        t: "ul",
        items: [
          "Pehli baar try kar rahe hain: Combo lijiye, ek laddu aur ek mathri, dono ka swaad ek saath.",
          "Parivaar ke saath baantna hai: Do Combo, jisme 2 laddu aur 2 mathri aate hain.",
          "Meetha pasand hai, khasta kam: sirf laddu.",
          "Chai ke saath kuch crispy chahiye: sirf mathri.",
          "Kisi ko gift dena hai: Combo ya Do Combo, taaki dono cheezein mil jaayein.",
        ],
      },
      { t: "h2", text: "Pack aur label" },
      {
        t: "p",
        text:
          "Har pack par batch details aur nutrition values likhi hoti hain, taaki aap jaan sakein ki kya le rahe hain. Sab kuch professional, hygienic unit mein taiyaar hota hai.",
      },
    ],
    faq: [
      { q: "Combo mein kya milta hai?", a: "1 laddu aur 1 mathri. Do Combo mein 2 laddu aur 2 mathri." },
      { q: "Kya mathri namkeen hai?", a: "Nahi, ye elaichi wali meethi mathri hai." },
    ],
    related: ["mithai-gift-bhejne-ke-5-tareeke", "mathri-ko-taaza-rakhne-ke-tips"],
  },
  {
    slug: "mithai-gift-bhejne-ke-5-tareeke",
    title: "Mithai gift bhejne ke 5 tareeke: tyohaar, Bhai Dooj aur shaadi",
    description:
      "Door rehne waale apno ko mithai gift karne ke 5 aasaan mauke aur tareeke. Poore India mein delivery ke saath Seth ji ke laddu aur mathri.",
    keyword: "mithai gift online India",
    date: "2026-12-17",
    readMins: 3,
    intro:
      "Gift ka matlab hamesha mehnga hona nahi hota. Kabhi sabse achha gift wahi hota hai jo apne ghar ki yaad dilaye. Ye 5 mauke hain jab mithai bhejna sabse achha lagta hai.",
    body: [
      { t: "h2", text: "1. Tyohaar par" },
      { t: "p", text: "Diwali, Holi ya koi bhi tyohaar, door baithe parivaar ko mithai bhejiye. Order mein delivery ka pata unka daaliye, aur box seedha unke ghar pahunchega." },
      { t: "h2", text: "2. Raksha Bandhan aur Bhai Dooj" },
      { t: "p", text: "Bhai ya behen doosre shehar mein hain toh rakhi ya tika ke saath Seth ji ke laddu aur mathri bhejna ek achha tareeka hai." },
      { t: "h2", text: "3. Shaadi aur griha pravesh ke baad" },
      { t: "p", text: "Jo rishtedaar aa nahi paaye, unke liye mithai ka dibba bhejiye. Is chhote se kadam se rishte mazboot hote hain." },
      { t: "h2", text: "4. Hostel ya pardes mein padh rahe bachche ke liye" },
      { t: "p", text: "Ghar se door rehne waale bachche ko ghar ka swaad sabse zyada yaad aata hai. Ek box unke hostel ke pate par bhej dijiye." },
      { t: "h2", text: "5. Bina kisi bahane ke, bas yaad aane par" },
      { t: "p", text: "Kisi apne ki yaad aa rahi ho toh bahana mat dhundhiye. Ek box bhej dijiye." },
      { t: "h2", text: "Order karte waqt dhyan rakhein" },
      {
        t: "ul",
        items: [
          "Delivery ka pata aur mobile number sahi daaliye, kyunki courier isi par sampark karta hai.",
          "Order dispatch hone par tracking email aapko milta hai, aap use aage bhej sakte hain.",
          "Food item hone ki wajah se delivery ke baad return nahi hota, isliye pata ek baar dobara jaanch lijiye.",
        ],
      },
    ],
    faq: [
      { q: "Kya main kisi aur ke pate par mithai bhej sakta hoon?", a: "Haan, checkout par delivery ka pata jahan daalenge, order wahan pahunchega." },
    ],
    related: ["laddu-ya-mathri-gift-ya-combo-kaunsa-chunein", "sanwariya-seth-ke-laddu-mathri-online-kaise-mangwayein"],
  },
  {
    slug: "mathri-ko-taaza-rakhne-ke-tips",
    title: "Mathri ko taaza rakhne ke tips: kaise store karein",
    description:
      "Mathri aur laddu ko taaza aur khasta rakhne ke practical tips: kahan rakhein, kis cheez se bachayein aur best-before date kaise dekhein.",
    keyword: "mathri storage tips",
    date: "2026-12-17",
    readMins: 3,
    intro:
      "Khasta mathri tabhi achhi lagti hai jab woh taaza rahe. Thodi si dhyan rakhne wali baatein aapki mithai ko lambe samay tak achha rakhti hain.",
    body: [
      { t: "h2", text: "Sabse pehle: pack par best-before date dekhein" },
      {
        t: "p",
        text:
          "Har LADDU.CO pack par batch number, manufacturing date aur best-before date likhi hoti hai. Kitne din tak achha rahega, ye us date se hi jaanein.",
      },
      { t: "h2", text: "Store karne ke aasaan tareeke" },
      {
        t: "ul",
        items: [
          "Thandi, sukhi jagah rakhein, jahan seedhi dhoop na aaye.",
          "Nami se bachayein. Gili cheezein ya geele haath pack ke paas na laayein.",
          "Pack kholne ke baad baaki mithai ko airtight dibbe mein rakhein.",
          "Gas ya chulhe ke paas ki garam jagah par na rakhein.",
          "Saaf, sukhe chammach ya haath se hi nikaalein.",
        ],
      },
      { t: "h2", text: "Khaane se pehle" },
      {
        t: "p",
        text:
          "Pack kholne ke baad dekh lijiye ki mithai ki khushboo ya swaad kuch alag toh nahi. Kuch bhi galat lage toh na khayein aur hamein ladducosupport@gmail.com par batayein.",
      },
    ],
    faq: [
      { q: "Mathri kitne din chalti hai?", a: "Pack par likhi best-before date dekhiye. Har batch ki date label par hoti hai." },
      { q: "Pack kholne ke baad kaise rakhein?", a: "Airtight dibbe mein, thandi sukhi jagah par, nami aur dhoop se door." },
    ],
    related: ["laddu-ya-mathri-gift-ya-combo-kaunsa-chunein", "sanwariya-seth-ke-laddu-mathri-online-kaise-mangwayein"],
  },
  {
    slug: "sanwariya-seth-ji-ki-katha-teen-dhaam",
    title: "Sanwariya Seth ji ki katha aur Sanwariya Ji ke teen dhaam",
    description:
      "Sanwariya Seth ji ki lok-katha: 1840 ka sapna, teen murtiyaan aur Sanwariya Ji ke teen dhaam. Mewar ki maanyata ke anusaar jaankari.",
    keyword: "Sanwariya Seth history",
    date: "2026-12-17",
    readMins: 4,
    intro:
      "Sanwariya Seth ji Mewar ke sabse maane jaane dhaamon mein se ek hain. Yahan ki katha pidhiyon se sunayi jaati hai. Ye jaankari maanyata aur lok-katha par aadharit hai.",
    body: [
      { t: "h2", text: "Kaun hain Sanwariya Seth ji" },
      {
        t: "p",
        text:
          "Sanwariya Seth ji ko Shri Krishna ka roop maana jaata hai. Shyam varn ki murti ki wajah se unhe Sanwariya ya Sanwara Seth kehte hain. Bhakt unhe pyaar se Seth ji kehte hain.",
      },
      { t: "h2", text: "1840 ka sapna" },
      {
        t: "p",
        text:
          "Maanyata hai ki san 1840 mein bholaram gurjar naam ke ek gwale ko sapna aaya. Sapne ke anusaar ek jagah khudai ki gayi aur wahan se Shri Krishna ki murtiyaan prakat hui.",
      },
      { t: "h2", text: "Teen murtiyaan, teen dhaam" },
      {
        t: "p",
        text:
          "Katha ke anusaar teen murtiyaan mili thi, isliye aaj Sanwariya Ji ke teen dhaam maane jaate hain. Teeno ek-doosre se lagbhag 5 km ke daayre mein hain.",
      },
      {
        t: "ul",
        items: [
          "Prakatya Sthal, jahan murtiyaan prakat hui maani jaati hain.",
          "Bhadsoda ka dhaam.",
          "Sanwariya Ji ka main dhaam, jahan har saal lakhon bhakt aate hain.",
        ],
      },
      { t: "note", text: "Is katha ke kai roop sunne ko milte hain. Jaankari sthaniya maanyata par aadharit hai, aur alag-alag logon ke varnan thode alag ho sakte hain." },
      { t: "h2", text: "Ghar se door, Seth ji se door nahi" },
      {
        t: "p",
        text:
          "Jo bhakt ab bahar rehte hain, unke liye LADDU.CO Seth ji ke laddu aur mathri ghar tak laata hai. Hum ek independent brand hain, mandir ka prasad nahi.",
      },
    ],
    faq: [
      { q: "Sanwariya Ji ke kitne dhaam hain?", a: "Maanyata ke anusaar teen dhaam hain, jo ek-doosre se lagbhag 5 km ke daayre mein hain." },
      { q: "Sanwariya Seth ji kaun hain?", a: "Shyam varn ki Shri Krishna ki murti, jinhe bhakt pyaar se Seth ji kehte hain." },
    ],
    related: ["sanwariya-ji-yatra-guide-5-baatein", "sanwariya-seth-ke-laddu-mathri-online-kaise-mangwayein"],
  },
];

export function getPost(slug: string): Post | undefined {
  return POSTS.find((p) => p.slug === slug);
}

export function fmtDate(iso: string): string {
  return new Date(iso + "T00:00:00Z").toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });
}
