import { Song, SongSpeed } from '../types/song';

const BASE_TS = 1735689600000;

function makeSong(
  index: number,
  data: Omit<Song, 'ownerId' | 'createdAtMs' | 'updatedAtMs' | 'speed'> & { speed?: SongSpeed }
): Song {
  const ts = BASE_TS + index * 1000;
  return {
    ownerId: 'local',
    createdAtMs: ts,
    updatedAtMs: ts,
    ...data,
    speed: data.speed ?? 'Medium',
  };
}

export const CATALOG_SONGS: Song[] = [
  // ===================== 1. WEDDING SONGS =====================
  makeSong(101, {
    id: 'cat-wedding-banna-re',
    title: 'बन्ना रे बागाँ में झूला घाल्या (Banna Re Bagaan Mein)',
    singer: 'Traditional Folk',
    category: 'Wedding Songs',
    ragaGenre: 'Major',
    hindiLyrics: `बन्ना रे बागाँ में झूला घाल्या,
घाल्या जी म्हारा राजदुलारा बन्ना रे।

केसरिया पाग बन्ना रे सिर सोहे,
मोतियों की माला गले में मोहे,
घोड़ी चढ़ बन्ना ब्याहण चाल्या,
चाल्या जी म्हारा हठीला बन्ना रे।

ढोल नगाड़ा आँगन में बाजे,
सखियाँ मिलके मंगल गाजे,
बन्नी ने लावण बन्ना चाल्या,
चाल्या जी म्हारा प्यारा बन्ना रे।`,
    englishLyrics: '',
    musicalNotes: 'Scale: C Major | Taal: Keherwa | Rajasthani Wedding Banna',
    isFavourite: true,
  }),
  makeSong(102, {
    id: 'cat-wedding-banni-mhari',
    title: 'बन्नी म्हारी कोयलड़ी सी बोले (Banni Mhari Koyaldi)',
    singer: 'Traditional Folk',
    category: 'Wedding Songs',
    ragaGenre: 'Sarang',
    hindiLyrics: `बन्नी म्हारी कोयलड़ी सी बोले रे,
आँगन में खुशियों के रंग घोले रे।

चूड़ो सोहे बन्नी थारे हाथों में,
मेहंदी रची है सुहानी रातों में,
चुनरी ओढ़े जब बन्नी चाले रे,
आँगन में खुशियों के रंग घोले रे।

माता-पिता ने लाड लड़ाया,
सखियों ने मंगल गीत सुनाया,
ससुराल जाके मान बढ़ावे रे,
बन्नी म्हारी कोयलड़ी सी बोले रे।`,
    englishLyrics: '',
    musicalNotes: 'Scale: D Sarang | Taal: Dadra (6 beats) | Wedding Banni',
    isFavourite: false,
  }),
  makeSong(103, {
    id: 'cat-wedding-mehndi-rachni',
    title: 'मेहंदी राचणी लागी रे (Mehndi Rachni Laagi Re)',
    singer: 'Traditional Folk',
    category: 'Wedding Songs',
    ragaGenre: 'Major',
    hindiLyrics: `मेहंदी राचणी लागी रे,
बन्नी थारे गोरे-गोरे हाथों में,
मेहंदी राचणी लागी रे।

सोजत शहर से मेहंदी मंगाई,
भाभी ने मिलके खूब रचाई,
लाली पिया के नाम की छाई रे,
बन्नी थारे गोरे-गोरे हाथों में।

ढोलक बाजे मंजीरा खनके,
सखियाँ नाचे झूम-झूम के,
शादी की वेला शुभ आई रे,
मेहंदी राचणी लागी रे।`,
    englishLyrics: '',
    musicalNotes: 'Scale: G Major | Taal: Keherwa | Mehndi Ceremony',
    isFavourite: true,
  }),
  makeSong(104, {
    id: 'cat-wedding-baje-shehnai',
    title: 'बजे शहनाई दुल्हन आई (Baje Shehnai Dulhan Aayi)',
    singer: 'Wedding Band Set',
    category: 'Wedding Songs',
    ragaGenre: 'Major',
    hindiLyrics: `बजे शहनाई दुल्हन आई,
घर-आँगन में खुशियाँ छाई,
मंगल गीत गाओ सब मिलके,
शुभ घड़ी आज सुहानी आई।

फूलों से सजा है मंडप प्यारा,
दूल्हा-दुल्हन का रूप है न्यारा,
सात फेरों का बंधन पावन,
जन्मों का साथ निभाना सारा।

बड़ों का आशीष मिला भरपूर,
दुख-संकट सब हों कोसों दूर,
बजे शहनाई दुल्हन आई,
घर-आँगन में खुशियाँ छाई।`,
    englishLyrics: '',
    musicalNotes: 'Scale: F Major | Taal: Keherwa | Wedding Welcome',
    isFavourite: false,
  }),

  // ===================== 2. BIRTHDAY SONGS =====================
  makeSong(201, {
    id: 'cat-birthday-shubhkamna',
    title: 'जन्मदिन की हार्दिक बधाई (Happy Birthday Hindi Song)',
    singer: 'Celebration Set',
    category: 'Birthday songs',
    ragaGenre: 'Major',
    hindiLyrics: `जन्मदिन की हार्दिक बधाई हो,
जीवन में खुशियाँ सदा छाई हों,
हँसते रहो तुम फूलों की तरह,
हर पल में मीठी शहनाई हो।

तुम जियो हज़ारों साल यही दुआ है,
हर सुबह नई मुस्कान की हवा है,
सपने तुम्हारे सच हों सारे,
दिल से हमारी यही सदा है।

केक कटे और ताली बाजे,
अपनों के संग महफ़िल साजे,
जन्मदिन की हार्दिक बधाई हो,
जीवन में खुशियाँ सदा छाई हों।`,
    englishLyrics: '',
    musicalNotes: 'Scale: C Major | Rhythm: Clap + Keherwa | Birthday Main',
    isFavourite: true,
  }),
  makeSong(202, {
    id: 'cat-birthday-khushiyon-ka-deep',
    title: 'खुशियों का दीप जले आज (Khushiyon Ka Deep Jale)',
    singer: 'Celebration Set',
    category: 'Birthday songs',
    ragaGenre: 'Major',
    hindiLyrics: `खुशियों का दीप जले आज तुम्हारे नाम,
सूरज सा चमके तुम्हारा हर मुकाम।

साल दर साल यूँ ही बढ़ती रहे शान,
चेहरे पर खिलती रहे प्यारी मुस्कान,
माता-पिता का प्यार और बड़ों का आशीर्वाद,
संग रहे हरदम सबका सच्चा साथ।

गाओ बधाई का प्यारा ये तराना,
याद रहेगा जन्मदिन ये सुहाना,
खुशियों का दीप जले आज तुम्हारे नाम।`,
    englishLyrics: '',
    musicalNotes: 'Scale: G Major | Taal: Keherwa | Family Birthday',
    isFavourite: false,
  }),
  makeSong(203, {
    id: 'cat-birthday-mubarak-ho',
    title: 'आज का दिन है सबसे प्यारा (Aaj Ka Din Hai Sabse Pyara)',
    singer: 'Party Band Set',
    category: 'Birthday songs',
    ragaGenre: 'Major',
    hindiLyrics: `आज का दिन है सबसे प्यारा,
चमके किस्मत का हर तारा,
सब मिल बोलो हैप्पी बर्थडे,
गूंजे खुशियों का जयकारा।

नाचो गाओ जश्न मनाओ,
मीठा केक सबको खिलाओ,
हर ग़म जाए आज किनारे,
दिल से दिल को गले लगाओ।

बधाई हो बधाई जन्मदिन की आज,
सर पे सजे सदा कामयाबी का ताज।`,
    englishLyrics: '',
    musicalNotes: 'Scale: D Major | Tempo: 118 BPM | Upbeat Birthday',
    isFavourite: false,
  }),

  // ===================== 3. BAND PARTY SONG =====================
  makeSong(301, {
    id: 'cat-band-dhol-nagade',
    title: 'ढोल नगाड़े बाजे बारात में (Dhol Nagade Baaje Baraat Mein)',
    singer: 'Band Party Set',
    category: 'Band Party Song',
    ragaGenre: 'Major',
    hindiLyrics: `ढोल नगाड़े बाजे बारात में,
नाचे सब यार आज रात में,
बैंड बाजा और आतिशबाज़ी,
झूमे शहर सारी कायनात में।

दूल्हा राजा घोड़ी पे सवार,
संग चले यारों की बहार,
ट्रम्पेट गूंजे शहनाई बोले,
नाचो रे सब दिल खोल के यार।

थमे न पाँव आज धमाल मचाओ,
ताली बजाओ और सुर में गाओ,
ढोल नगाड़े बाजे बारात में,
नाचे सब यार आज रात में।`,
    englishLyrics: '',
    musicalNotes: 'Scale: C Major | Tempo: 126 BPM | Brass + Dhol Baraat',
    isFavourite: true,
  }),
  makeSong(302, {
    id: 'cat-band-nacho-gaao',
    title: 'नाचो गाओ झूमे सारा शहर (Nacho Gaao Jhoome Saara Shehar)',
    singer: 'Band Party Set',
    category: 'Band Party Song',
    ragaGenre: 'Major',
    hindiLyrics: `नाचो गाओ झूमे सारा शहर,
आज खुशियों की आई है लहर,
हाथ उठाके सब ठुमका लगाओ,
जश्न चलेगा शाम से सहर।

ढोलक की थाप पे दिल धड़के,
बैंड की धुन पे पाँव थिरके,
दोस्त रिश्तेदार सब आए हैं,
रंग जमा दो सब मिलजुल के।

बोलो तारा रा रा धूम मची है,
महफ़िल आज बड़ी खूब सजी है,
नाचो गाओ झूमे सारा शहर।`,
    englishLyrics: '',
    musicalNotes: 'Scale: G Major | Tempo: 130 BPM | Fast Dance Beat',
    isFavourite: false,
  }),
  makeSong(303, {
    id: 'cat-band-rang-jama-de',
    title: 'रंग जमा दे आज की शाम (Rang Jama De Aaj Ki Shaam)',
    singer: 'Band Party Set',
    category: 'Band Party Song',
    ragaGenre: 'Minor',
    hindiLyrics: `रंग जमा दे आज की शाम,
बैंड बाजे का गूँजे नाम,
सुर और ताल की जादूगरी से,
दिल को मिले सुकून तमाम।

शहनाई की मीठी तान उठी,
झूमने लगी है टोली सभी,
कदम से कदम मिलाकर चलो,
खुशियों की ये रात बड़ी प्यारी।

बाजे ढोल तो मन खिल जाए,
हर चेहरा आज मुस्कुराए,
रंग जमा दे आज की शाम।`,
    englishLyrics: '',
    musicalNotes: 'Scale: A Minor | Tempo: 120 BPM | Procession Entry',
    isFavourite: false,
  }),

  // ===================== 4. ORCHESTRA COLLECTION =====================
  makeSong(401, {
    id: 'cat-orch-chandni-raat',
    title: 'चाँदनी रात में सुरों की महफ़िल (Chandni Raat Mein)',
    singer: 'Orchestra Set',
    category: 'Orchestra Collection',
    ragaGenre: 'Minor',
    hindiLyrics: `चाँदनी रात में सुरों की महफ़िल सजी है,
दिल के हर कोने में मीठी धुन बजी है।

ख़ामोश हवाएँ भी गीत गुनगुनाएँ,
बीते हुए लम्हे फिर याद आएँ,
सितारों की छाँव में बांसुरी पुकारे,
मन के समंदर में उठे नए किनारे।

ग़ज़ल की तरह ये शाम ढल रही है,
सुरों की शमा धीरे-धीरे जल रही है,
चाँदनी रात में सुरों की महफ़िल सजी है।`,
    englishLyrics: '',
    musicalNotes: 'Scale: D Minor | Taal: Dadra | Soft Orchestra Melody',
    isFavourite: true,
  }),
  makeSong(402, {
    id: 'cat-orch-dil-ki-taaron',
    title: 'दिल की तारों पर बजी सरगम (Dil Ki Taaron Par Baji Sargam)',
    singer: 'Orchestra Set',
    category: 'Orchestra Collection',
    ragaGenre: 'Major',
    hindiLyrics: `दिल की तारों पर बजी सरगम नई,
ज़िंदगी में खुशियों की रुत आ गई।

वायलिन और गिटार की मीठी झंकार,
लेकर आई है संगीत की बहार,
सुर से सुर मिले जब मंच के ऊपर,
झूम उठे सारा आलम बेकरार।

सा रे ग म प ध नि सा गूंजे यहाँ,
हर दिल में बसे प्यार का जहाँ,
दिल की तारों पर बजी सरगम नई।`,
    englishLyrics: '',
    musicalNotes: 'Scale: E Major | Taal: Keherwa | Stage Orchestra',
    isFavourite: false,
  }),
  makeSong(403, {
    id: 'cat-orch-shaam-dhale-sarang',
    title: 'शाम ढले जब राग सारंग गूँजे (Shaam Dhale Raag Sarang)',
    singer: 'Orchestra Set',
    category: 'Orchestra Collection',
    ragaGenre: 'Sarang',
    hindiLyrics: `शाम ढले जब राग सारंग गूँजे,
मन के उपवन में नई कलियाँ खिलें।

नी सा रे म प नि साँ की तान लगे,
ठंडी पवन संग मधुर गान लगे,
तबले की थाप और हारमोनियम का साथ,
सुरों की गंगा में डूबे हर एक बात।

संगीत की ये धारा अनमोल है,
हर सुर में छिपा मीठा बोल है,
शाम ढले जब राग सारंग गूँजे।`,
    englishLyrics: '',
    musicalNotes: 'Scale: C# Sarang | Taal: Teen Taal / Keherwa | Semi-Classical',
    isFavourite: false,
  }),

  // ===================== 5. MAYRA SONGS =====================
  makeSong(501, {
    id: 'cat-mayra-veerji-mhara',
    title: 'वीरजी म्हारा मायरो लेर आवो (Veerji Mhara Mayro)',
    singer: 'Traditional Rajasthani',
    category: 'Mayra Songs',
    ragaGenre: 'Major',
    hindiLyrics: `वीरजी म्हारा मायरो लेर आवो जी,
बहनड़ी जोवे थारी बाट,
म्हारा प्यारा वीरजी आवो जी।

कुंकुम अक्षत थाल सजाया,
द्वारे तोरण मंगल गाया,
बहन के घर खुशियों की वेला,
मायरो भरने बीरा आया जी।

माँ जाया भाई जब आँगन आवे,
बहन के मन में हर्ष समावे,
चुनरी ओढ़ावे और मान बढ़ावे,
वीरजी म्हारा मायरो लेर आवो जी।`,
    englishLyrics: '',
    musicalNotes: 'Scale: C Major | Taal: Keherwa | Traditional Mayra Welcome',
    isFavourite: true,
  }),
  makeSong(502, {
    id: 'cat-mayra-bharwa-aaya',
    title: 'मायरो भरवा आया रे म्हारा बीरा (Mayro Bharwa Aaya Re)',
    singer: 'Traditional Rajasthani',
    category: 'Mayra Songs',
    ragaGenre: 'Sarang',
    hindiLyrics: `मायरो भरवा आया रे म्हारा बीरा,
चुनरी ल्याया रंगीली रे,
मायरो भरवा आया रे।

बहनड़ी ने तिलक लगायो,
आरती उतार हरख जतायो,
मामेरा की शोभा न्यारी,
सारा कुटुंब मिल हर्षायो रे।

नरसी भगत की याद दिलावे,
भाई-बहन को प्यार निभावे,
युग-युग जीवे म्हारा बीरा,
मायरो भरवा आया रे।`,
    englishLyrics: '',
    musicalNotes: 'Scale: D Sarang | Taal: Dadra | Marwari Mayra Folk',
    isFavourite: false,
  }),
  makeSong(503, {
    id: 'cat-mayra-behan-ki-aankhon',
    title: 'बहन की आँखों में खुशियों के मोती (Mayra Emotional Geet)',
    singer: 'Rajasthani Folk Set',
    category: 'Mayra Songs',
    ragaGenre: 'Minor',
    hindiLyrics: `बहन की आँखों में खुशियों के मोती,
आया है भैया मायरा लेके आज,
प्यार का रिश्ता सबसे अनमोल,
सर पे सजे सदा भैया का ताज।

बचपन की यादें फिर ताज़ा हुईं,
मायके की गलियाँ आँगन में आईं,
भाई का हाथ जब सिर पर रखा,
बहन के दिल की हर दुआ रंग लाई।

सदा बना रहे ये पावन स्नेह,
भरा रहे खुशियों से दोनों का गेह।`,
    englishLyrics: '',
    musicalNotes: 'Scale: D Minor | Taal: Keherwa | Emotional Mayra',
    isFavourite: false,
  }),

  // ===================== 6. RAJASTHANI MAND =====================
  makeSong(601, {
    id: 'cat-mand-ghoomar',
    title: 'घूमर रमवा ने आपां जास्याँ (Ghoomar Traditional Folk)',
    singer: 'Traditional Rajasthani',
    category: 'Rajasthani Mand',
    ragaGenre: 'Major',
    hindiLyrics: `म्हारी घूमर छै नखराली ए माँ,
घूमर रमवा म्हें जास्याँ।

ओ राज री घूमर रमवा म्हें जास्याँ,
म्हाने रमता ने काजल टीकी ल्याद्यो ए माँ,
घूमर रमवा म्हें जास्याँ।

लहँगो घुमेरदार सोहे रे,
चुनरी का रंग मन मोहे रे,
ढोलक की थाप पे झूम-झूम नाचे,
म्हारी घूमर छै नखराली ए माँ।`,
    englishLyrics: '',
    musicalNotes: 'Scale: C Major | Taal: Keherwa | Traditional Ghoomar',
    isFavourite: true,
  }),
  makeSong(602, {
    id: 'cat-mand-panihari',
    title: 'पणिहारी जी ले चलो म्हारे देश (Panihari Folk)',
    singer: 'Traditional Rajasthani',
    category: 'Rajasthani Mand',
    ragaGenre: 'Sarang',
    hindiLyrics: `पणिहारी जी पणिहारी जी,
सिर पे मटकी धर चाली पणिहारी जी।

कुएँ के काँठे पे सखियाँ खड़ी,
पायल की छन-छन मधुर बड़ी,
मरुधरा की पावन धरती पे,
मीठे पानी की गागर भरी।

रंगीली चुनरी लहरावे हवा में,
लोकगीत गूंजे सारी दिशा में,
पणिहारी जी पणिहारी जी।`,
    englishLyrics: '',
    musicalNotes: 'Scale: D Sarang | Taal: Keherwa | Rajasthani Folk',
    isFavourite: false,
  }),
  makeSong(603, {
    id: 'cat-mand-morni-bagaan',
    title: 'मोरनी बागाँ माँ बोली आधी रात माँ (Morni Bagaan Ma)',
    singer: 'Traditional Rajasthani',
    category: 'Rajasthani Mand',
    ragaGenre: 'Minor',
    hindiLyrics: `मोरनी बागाँ माँ बोली आधी रात माँ,
छननन बाजे पायलड़ियाँ।

सोलह सिंगार सजी मारवाड़ की गोरी,
चंदा सी चमके चुनरी री कोरी,
बागाँ में कोयल भी मीठा स्वर गावे,
मोरनी बागाँ माँ बोली आधी रात माँ।

ढोल नगाड़ा संग सारंगी बाजे,
राजस्थानी लोक सुर आँगन में साजे,
छननन बाजे पायलड़ियाँ।`,
    englishLyrics: '',
    musicalNotes: 'Scale: A Minor / Mand Ang | Taal: Keherwa',
    isFavourite: false,
  }),

  // ===================== 7. GARBA , DANDIYA SONGS =====================
  makeSong(701, {
    id: 'cat-garba-ambe-maa',
    title: 'अंबे माँ का पावन गरबा (Ambe Maa Garba Vandana)',
    singer: 'Traditional Navratri',
    category: 'Garba , Dandiya Songs',
    ragaGenre: 'Major',
    hindiLyrics: `जय अंबे गौरी मैया, गरबे में पधारो माँ,
भक्तों के आँगन में, ज्योति जगाओ माँ।

नौ दिन नवरात्रि का पावन त्योहार आया,
लाल चुनरी ओढ़े मैया का दरबार सजाया,
ताली बजाके सब गरबा रचाएँ,
माँ के चरणों में शीश झुकाएँ।

ढोल बाजे नगाड़ा गूंजे,
शक्ति स्वरूपा जग सारा पूजे,
जय अंबे गौरी मैया, गरबे में पधारो माँ।`,
    englishLyrics: '',
    musicalNotes: 'Scale: C Major | Taal: 6/8 Garba Beat | Navratri Opener',
    isFavourite: true,
  }),
  makeSong(702, {
    id: 'cat-garba-dholida',
    title: 'ढोलिड़ा ढोल रे वगाड़ (Dholida Garba Folk)',
    singer: 'Traditional Garba',
    category: 'Garba , Dandiya Songs',
    ragaGenre: 'Major',
    hindiLyrics: `ढोलिड़ा ढोल रे वगाड़,
आजे रमवो छे गरबो सारी रात।

रंग-बिरंगी चनिया चोली,
नाचे झूमके भक्तों की टोली,
माँ भवानी के नाम की धुन में,
डांडिया खनके आज सारी रात।

एक ताली दो ताली तीन ताली मारो,
घूम-घूम के गरबा खेलो प्यारो,
ढोलिड़ा ढोल रे वगाड़,
आजे रमवो छे गरबो सारी रात।`,
    englishLyrics: '',
    musicalNotes: 'Scale: G Major | Taal: Garba Hinch | High Energy',
    isFavourite: true,
  }),
  makeSong(703, {
    id: 'cat-garba-dandiya-raas',
    title: 'खेलैया आओ डांडिया रास रचाएँ (Dandiya Raas Geet)',
    singer: 'Garba Party Set',
    category: 'Garba , Dandiya Songs',
    ragaGenre: 'Sarang',
    hindiLyrics: `खेलैया आओ डांडिया रास रचाएँ,
माँ शेरावाली के गुण सब गाएँ।

खन-खन खनके लकड़ी की डांडियाँ,
झिलमिल चमके रात की चाँदनियाँ,
कदम मिलाकर गोल घेरे में,
झूम-झूम कर नाचें सखियाँ।

मैया की कृपा बरसे अपार,
खुशियों से भर जाए हर घर-द्वार,
खेलैया आओ डांडिया रास रचाएँ।`,
    englishLyrics: '',
    musicalNotes: 'Scale: D Sarang | Taal: Dandiya 8-beat | Fast Finale',
    isFavourite: false,
  }),

  // ===================== 8. JAIN SONGS =====================
  makeSong(801, {
    id: 'cat-jain-namokar',
    title: 'णमोकार महामंत्र स्तुति (Namokar Mahamantra Stuti)',
    singer: 'Traditional Jain',
    category: 'Jain songs',
    ragaGenre: 'Major',
    hindiLyrics: `णमो अरिहंताणं, णमो सिद्धाणं,
णमो आइरियाणं, णमो उवज्झायाणं,
णमो लोए सव्वसाहूणं।

एसो पंच णमोक्कारो, सव्व पावप्पणासणो,
मंगलाणं च सव्वेसिं, पढ़मं हवई मंगलं।

पाँच परमेष्ठी के चरणों में वंदन,
मिट जाए भव-भव का सारा बंधन,
अहिंसा, सत्य और संयम की राह,
णमोकार मंत्र से जीवन हो पावन।`,
    englishLyrics: '',
    musicalNotes: 'Scale: C Major | Calm Devotional | Jain Opening Stuti',
    isFavourite: true,
  }),
  makeSong(802, {
    id: 'cat-jain-mahaveer-prabhu',
    title: 'महावीर प्रभु की जयकार (Mahaveer Prabhu Stavan)',
    singer: 'Jain Bhakti Set',
    category: 'Jain songs',
    ragaGenre: 'Major',
    hindiLyrics: `महावीर प्रभु की जयकार बोलो,
अहिंसा का अमृत सब मन में घोलो।

जियो और जीने दो संदेश दिया,
करुणा का दीपक जग में जलाया,
राग-द्वेष को त्याग के तुमने,
मोक्ष मार्ग का पथ दिखलाया।

त्रिशला नंदन स्वामी प्यारे,
भक्त खड़े हैं तेरे द्वारे,
महावीर प्रभु की जयकार बोलो।`,
    englishLyrics: '',
    musicalNotes: 'Scale: G Major | Taal: Keherwa | Jain Stavan',
    isFavourite: false,
  }),
  makeSong(803, {
    id: 'cat-jain-parshvanath',
    title: 'पार्श्वनाथ प्रभु प्यारे (Parshvanath Stavan)',
    singer: 'Jain Bhakti Set',
    category: 'Jain songs',
    ragaGenre: 'Minor',
    hindiLyrics: `पार्श्वनाथ प्रभु प्यारे, हम आए तेरे द्वारे,
संकट हरने वाले, तू ही सबके सहारे।

नाग-नागिनी की रक्षा की तुमने,
क्षमा और दया की राह दिखाई,
तेरे नाम का जो भी जाप करे,
उसके जीवन में शांति है आई।

भक्ति भाव से आरती उतारें,
तेरी मूरत को मन में निहारें,
पार्श्वनाथ प्रभु प्यारे, हम आए तेरे द्वारे।`,
    englishLyrics: '',
    musicalNotes: 'Scale: D Minor | Taal: Dadra | Devotional Stavan',
    isFavourite: false,
  }),
  makeSong(804, {
    id: 'cat-jain-maitri-bhavna',
    title: 'मैत्री भाव प्रार्थना गीत (Maitri Bhavna Jain Prayer)',
    singer: 'Jain Bhakti Set',
    category: 'Jain songs',
    ragaGenre: 'Sarang',
    hindiLyrics: `सब जीवों से मैत्री भाव रहे,
दिल में न किसी से बैर रहे,
करुणा और क्षमा का दीप जले,
जीवन में सदा शुभ खैर रहे।

गुणी जनों को देख मन हर्षे,
दुखी जनों पर दया बरसे,
सत्य-अहिंसा धर्म हमारा,
हर प्राणी में प्रभु का दर्शन हो सारा।

शांति मिले इस सारे जग को,
सद्बुद्धि मिले हर एक पग को।`,
    englishLyrics: '',
    musicalNotes: 'Scale: C# Sarang | Peaceful Prayer Tempo',
    isFavourite: false,
  }),

  // ===================== 9. HINDI BHAJAN =====================
  makeSong(901, {
    id: 'cat-bhajan-achyutam-keshavam',
    title: 'अच्युतम केशवम कृष्ण दामोदरम (Achyutam Keshavam)',
    singer: 'Traditional Bhajan',
    category: 'Hindi bhajan',
    ragaGenre: 'Major',
    hindiLyrics: `अच्युतम केशवम कृष्ण दामोदरम,
राम नारायणम जानकी वल्लभम।

कौन कहते हैं भगवान आते नहीं,
तुम मीरा के जैसे बुलाते नहीं।

कौन कहते हैं भगवान खाते नहीं,
बेर शबरी के जैसे खिलाते नहीं।

कौन कहते हैं भगवान सोते नहीं,
माँ यशोदा के जैसे सुलाते नहीं।

कौन कहते हैं भगवान नाचते नहीं,
गोपियों की तरह तुम नचाते नहीं।

अच्युतम केशवम कृष्ण दामोदरम,
राम नारायणम जानकी वल्लभम।`,
    englishLyrics: '',
    musicalNotes: 'Scale: C Major | Taal: Keherwa | Classic Krishna Bhajan',
    isFavourite: true,
  }),
  makeSong(902, {
    id: 'cat-bhajan-om-jai-jagdish',
    title: 'ॐ जय जगदीश हरे आरती (Om Jai Jagdish Hare)',
    singer: 'Traditional Aarti',
    category: 'Hindi bhajan',
    ragaGenre: 'Major',
    hindiLyrics: `ॐ जय जगदीश हरे, स्वामी जय जगदीश हरे,
भक्त जनों के संकट, क्षण में दूर करे।

जो ध्यावे फल पावे, दुख बिनसे मन का,
सुख संपत्ति घर आवे, कष्ट मिटे तन का।

मात-पिता तुम मेरे, शरण गहूँ किसकी,
तुम बिन और न दूजा, आस करूँ जिसकी।

तुम पूरण परमात्मा, तुम अंतरयामी,
पारब्रह्म परमेश्वर, तुम सबके स्वामी।

दीनबंधु दुखहर्ता, तुम ठाकुर मेरे,
अपने हाथ बढ़ाओ, द्वार पड़ा तेरे।

ॐ जय जगदीश हरे, स्वामी जय जगदीश हरे।`,
    englishLyrics: '',
    musicalNotes: 'Scale: C Major | Taal: Keherwa | Traditional Aarti',
    isFavourite: true,
  }),
  makeSong(903, {
    id: 'cat-bhajan-raghupati-raghav',
    title: 'रघुपति राघव राजा राम (Raghupati Raghav Raja Ram)',
    singer: 'Traditional Ram Dhun',
    category: 'Hindi bhajan',
    ragaGenre: 'Major',
    hindiLyrics: `रघुपति राघव राजा राम,
पतित पावन सीता राम।

सीता राम, सीता राम,
भज प्यारे तू सीता राम।

ईश्वर अल्लाह तेरो नाम,
सबको सन्मति दे भगवान।

रघुपति राघव राजा राम,
पतित पावन सीता राम।`,
    englishLyrics: '',
    musicalNotes: 'Scale: F Major | Taal: Keherwa | Ram Dhun',
    isFavourite: false,
  }),
  makeSong(904, {
    id: 'cat-bhajan-hanuman-vandana',
    title: 'श्री हनुमान वंदना (Hanuman Vandana)',
    singer: 'Traditional Tulsidas',
    category: 'Hindi bhajan',
    ragaGenre: 'Sarang',
    hindiLyrics: `श्रीगुरु चरन सरोज रज, निज मनु मुकुरु सुधारि,
बरनउँ रघुबर बिमल जसु, जो दायकु फल चारि।

बुद्धिहीन तनु जानिके, सुमिरौं पवन-कुमार,
बल बुधि बिद्या देहु मोहिं, हरहु कलेस बिकार।

पवन तनय संकट हरन, मंगल मूरति रूप,
राम लखन सीता सहित, हृदय बसहु सुर भूप।

बोलिए सियावर रामचंद्र की जय,
पवनसुत हनुमान की जय।`,
    englishLyrics: '',
    musicalNotes: 'Scale: D Sarang | Devotional Doha & Vandana',
    isFavourite: false,
  }),

  // ===================== 10. QAWWALI =====================
  makeSong(1001, {
    id: 'cat-qawwali-chhaap-tilak',
    title: 'छाप तिलक सब छीनी (Chhaap Tilak Sab Chheeni)',
    singer: 'Amir Khusrau (Traditional)',
    category: 'Qawwali',
    ragaGenre: 'Sarang',
    hindiLyrics: `छाप तिलक सब छीनी रे मोसे नैना मिलाइके,
बात अगम कह दीनी रे मोसे नैना मिलाइके।

प्रेम भटी का मदवा पिलाइके,
मतवारी कर दीनी रे मोसे नैना मिलाइके।

गोरी-गोरी बइयाँ हरी-हरी चूड़ियाँ,
बइयाँ पकड़ हर लीनी रे मोसे नैना मिलाइके।

बल-बल जाऊँ मैं तोरे रंग रेज़वा,
अपनी सी रंग दीनी रे मोसे नैना मिलाइके।

ख़ुसरो निज़ाम के बल-बल जाए,
मोहे सुहागन कीनी रे मोसे नैना मिलाइके।`,
    englishLyrics: '',
    musicalNotes: 'Scale: C# / Sarang-Khamaj Ang | Taal: Keherwa (Qawwali Clap)',
    isFavourite: true,
  }),
  makeSong(1002, {
    id: 'cat-qawwali-dama-dam',
    title: 'दमा दम मस्त क़लंदर (Dama Dam Mast Qalandar)',
    singer: 'Traditional Sufi Qawwali',
    category: 'Qawwali',
    ragaGenre: 'Major',
    hindiLyrics: `ओ लाल मेरी पत रखियो बला झूले लालण,
सिंधड़ी दा, सेहवण दा, सखी शहबाज़ क़लंदर,
दमा दम मस्त क़लंदर, अली दम दम दे अंदर।

चार चिराग़ तेरे बरन हमेशा,
पंजवाँ मैं बालण आई आं बला झूले लालण।

हिंद सिंध पीरा तेरी नौबत बाजे,
नाल वजे घड़ियाल बला झूले लालण।

हर दम पीरा तेरी खैर होवे,
नाम-ए-अली बेड़ा पार लगा जावे,
दमा दम मस्त क़लंदर, अली दम दम दे अंदर।`,
    englishLyrics: '',
    musicalNotes: 'Scale: C Major / Bilawal | Taal: Fast Qawwali Keherwa',
    isFavourite: true,
  }),
  makeSong(1003, {
    id: 'cat-qawwali-man-kunto-maula',
    title: 'मन कुन्तो मौला — सूफ़ी क़व्वाली (Man Kunto Maula)',
    singer: 'Amir Khusrau (Traditional)',
    category: 'Qawwali',
    ragaGenre: 'Minor',
    hindiLyrics: `मन कुन्तो मौला, फ़-हाज़ा अली-उन मौला,
दिल में बस जाए जो इश्क़-ए-हक़ीक़ी,
हर साँस बोले मौला अली मौला।

तारीख़ गवाह है सूफ़ी इस तराने की,
महफ़िल में गूँजे सदा दीवाने की,
दिल की हर धड़कन में नूर समाए,
हाथ उठाकर सब मिलके गाएँ।

मन कुन्तो मौला, फ़-हाज़ा अली-उन मौला।`,
    englishLyrics: '',
    musicalNotes: 'Scale: A Minor | Taal: Qawwali Keherwa | Classic Sufi',
    isFavourite: false,
  }),

  // ===================== 11. MY SHOW PLAYLIST =====================
  makeSong(1101, {
    id: 'cat-show-welcome-opener',
    title: 'स्वागतम् शुभ स्वागतम् — शो ओपनिंग (Show Welcome Song)',
    singer: 'Live Stage Opener',
    category: 'My show playlist',
    ragaGenre: 'Major',
    hindiLyrics: `स्वागतम् शुभ स्वागतम्, आए हुए मेहमानों का,
दिल से करते हैं अभिनंदन, आज के सभी मेज़बानों का।

संगीत की इस प्यारी शाम में,
खो जाइए सुरों के पैगाम में,
ताली की गड़गड़ाहट से करिए शुरुआत,
यादगार बनेगी आज की ये रात।

स्वागतम् शुभ स्वागतम्,
आइए मिलके सजाएँ खुशियों का मौसम।`,
    englishLyrics: '',
    musicalNotes: 'Scale: C Major | Stage Show Opening Number',
    isFavourite: true,
  }),
  makeSong(1102, {
    id: 'cat-show-taali-bajao',
    title: 'ताली बजाओ सुर मिलाओ (Live Crowd Entertainment)',
    singer: 'Live Stage Set',
    category: 'My show playlist',
    ragaGenre: 'Major',
    hindiLyrics: `ताली बजाओ सुर मिलाओ, आज की शाम हमारे नाम,
छोड़ो सारी फ़िक्र जहाँ की, झूमो गाओ सरेआम।

आगे वाले भी हाथ उठाओ,
पीछे वाले भी साथ निभाओ,
ढोलक, कीबोर्ड, गिटार की ताल पे,
मिलकर सारा हॉल हिलाओ।

सुर का जादू ऐसा चलेगा,
हर दिल आज खुशी से खिलेगा,
ताली बजाओ सुर मिलाओ।`,
    englishLyrics: '',
    musicalNotes: 'Scale: G Major | Tempo: 124 BPM | Interactive Crowd Song',
    isFavourite: false,
  }),
  makeSong(1103, {
    id: 'cat-show-finale',
    title: 'फिर मिलेंगे मुस्कुराते हुए — शो समापन (Show Finale)',
    singer: 'Live Stage Closing',
    category: 'My show playlist',
    ragaGenre: 'Minor',
    hindiLyrics: `फिर मिलेंगे मुस्कुराते हुए,
सुरों की यादें दिल में बसाते हुए।

आपका प्यार और तालियों की गूँज,
हमेशा रहेगी हमारे साथ,
शुक्रिया दिल से हर एक श्रोता का,
जिन्होंने सजाई आज की रात।

अलविदा नहीं ये तो बस एक पड़ाव है,
संगीत से जुड़ा अपना प्यारा लगाव है,
फिर मिलेंगे मुस्कुराते हुए।`,
    englishLyrics: '',
    musicalNotes: 'Scale: E Minor | Warm Emotional Show Closer',
    isFavourite: false,
  }),

  // ===================== 12. BOLLYWOOD SONGS (READY RETRO STAGE MEDLEYS) =====================
  makeSong(1201, {
    id: 'cat-bollywood-retro-medley',
    title: 'सुहाने सफ़र की पुरानी यादें (Retro Bollywood Style Medley)',
    singer: 'Stage Orchestra',
    category: 'Bollywood songs',
    ragaGenre: 'Major',
    hindiLyrics: `सुहाने सफ़र की पुरानी यादें,
मीठी धुनें और प्यारी बातें,
जब भी मंच पर सुर छेड़ें हम,
लौट आएँ वो सुनहरी रातें।

कभी हँसना, कभी गुनगुनाना,
गीतों से दिल का हाल सुनाना,
सदाबहार नग़मों की इस महफ़िल में,
हर कोई हो जाता है दीवाना।

सुर से सुर जुड़े तो रंग जम जाए,
हर चेहरा संगीत में खो जाए,
सुहाने सफ़र की पुरानी यादें।`,
    englishLyrics: '',
    musicalNotes: 'Scale: C Major | Classic Retro Stage Warmup',
    isFavourite: false,
  }),
  makeSong(1202, {
    id: 'cat-bollywood-melodic-ballad',
    title: 'दिल के झरोखे से एक नग़मा (Classic Retro Ballad)',
    singer: 'Stage Orchestra',
    category: 'Bollywood songs',
    ragaGenre: 'Minor',
    hindiLyrics: `दिल के झरोखे से एक नग़मा आया,
ख़ामोश शामों को सुरों से सजाया।

चाँद ने भी ठहर कर सुना ये गीत,
दिल की धड़कन बनी इसकी मीत,
बीते ज़माने की मीठी कसक में,
छुपी हुई है अनकही प्रीत।

जब भी बजे ये कोमल तराना,
याद आए वो सुनहरा ज़माना,
दिल के झरोखे से एक नग़मा आया।`,
    englishLyrics: '',
    musicalNotes: 'Scale: C# Minor | Soft Retro Orchestra Ballad',
    isFavourite: false,
  }),
];
