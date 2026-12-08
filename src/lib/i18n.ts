import { RagaGenre, SongCategory, SongSpeed } from '../types/song';

export type AppLanguage = 'en' | 'hi';

export interface Translations {
  brandName: string;
  subtitle: string;
  newSongBtn: string;
  connectCloudBtn: string;
  connectingCloud: string;
  cloudConnectedLabel: string;
  signOut: string;
  googleSignInBtn: string;
  googleSigningIn: string;
  googleWelcomeTitle: string;
  googleWelcomeDesc: string;
  googleContinueBtn: string;
  adminPanelBtn: string;
  adminLoginBtn: string;
  adminLoggingIn: string;
  adminActiveLabel: string;
  adminWelcomeToast: string;
  userWelcomeToast: (name: string) => string;
  adminNotAllowedToast: string;
  adminOnlyDeleteToast: string;
  syncLocalBtn: (count: number) => string;
  syncing: string;
  backupCopyBtn: string;
  restoreBackupBtn: string;
  restoring: string;
  songsCategoryLabel: string;
  selectCategoryPlaceholder: string;
  optionAllSongs: string;
  optionFavourites: string;
  searchPlaceholder: string;
  clearSearch: string;
  googleSearchHeading: string;
  googleSearchPlaceholder: string;
  googleSearchBtn: string;
  googleSearchNoMatchBtn: string;
  adLabel: string;
  adPlaceholderTitle: string;
  adPlaceholderSub: string;
  footerAbout: string;
  footerContact: string;
  footerPrivacy: string;
  footerDisclaimer: string;
  footerRights: string;
  selectCategoryHint: string;
  showAllQuickLink: string;
  showFavouritesQuickLink: string;
  songCountLabel: (count: number) => string;
  noMatchTitle: string;
  noMatchDesc: string;
  emptyCategoryTitle: string;
  emptyCategoryDesc: string;
  editorAddHeading: string;
  editorEditHeading: string;
  fieldSongName: string;
  fieldTitlePlaceholder: string;
  fieldSinger: string;
  fieldSingerPlaceholder: string;
  fieldCategory: string;
  fieldRagaGenre: string;
  fieldSpeed: string;
  markFavourite: string;
  markedFavourite: string;
  fieldHindiLyrics: string;
  fieldHindiPlaceholder: string;
  editorGoogleLyricsBtn: string;
  editorPasteLyricsBtn: string;
  editorClearLyricsBtn: string;
  editorGoogleHintNeedTitle: string;
  editorPasteSuccess: string;
  editorPasteEmpty: string;
  editorPasteFallback: string;
  fieldEnglishLyrics: string;
  fieldEnglishPlaceholder: string;
  fieldNotes: string;
  fieldNotesHint: string;
  fieldNotesPlaceholder: string;
  submitSaveBtn: string;
  saveChangesBtn: string;
  saving: string;
  cancelBtn: string;
  readLyrics: string;
  unknownSinger: string;
  labelHindi: string;
  labelEnglish: string;
  labelNotes: string;
  tabAll: string;
  tabHindi: string;
  tabEnglish: string;
  tabNotes: string;
  copyAll: string;
  copyHindi: string;
  copyEnglish: string;
  copyNotes: string;
  exportPdf: string;
  creatingPdf: string;
  exportTxt: string;
  edit: string;
  delete: string;
  close: string;
  favourite: string;
  favourited: string;
  updatedLabel: string;
  noHindiYet: string;
  noEnglishYet: string;
  noNotesYet: string;
  deleteModalTitle: string;
  deleteModalDesc: (title: string) => string;
  deleteConfirmBtn: string;
  deletingBtn: string;
  matchedIn: string;
  matchTitle: string;
  matchSinger: string;
  matchCategory: string;
  matchRaga: string;
  matchHindi: string;
  matchEnglish: string;
  matchNotes: string;
  toastSignedIn: string;
  toastSignInCancelled: string;
  toastSignInError: string;
  toastUnauthorizedDomain: string;
  toastGoogleDisabled: string;
  toastSignedOut: string;
  toastSignOutError: string;
  toastImported: (count: number) => string;
  toastBackupDone: (count: number) => string;
  toastBackupEmpty: string;
  toastRestoreDone: (count: number) => string;
  toastRestoreError: string;
  toastSongUpdated: string;
  toastSongSavedCloud: string;
  toastSongSavedLocal: string;
  toastFavAdded: string;
  toastFavRemoved: string;
  toastSongDeleted: (title: string) => string;
  toastCopiedAll: string;
  toastCopiedHindi: string;
  toastCopiedEnglish: string;
  toastCopiedNotes: string;
  toastCopyError: string;
  toastTxtDownloaded: string;
  toastTxtError: string;
  toastPdfDownloaded: string;
  toastPdfError: string;
  categories: Record<SongCategory, string>;
  ragaGenres: Record<RagaGenre, string>;
  speeds: Record<SongSpeed, string>;
}

export const TRANSLATIONS: Record<AppLanguage, Translations> = {
  en: {
    brandName: 'My Songs Lyrics',
    subtitle: 'Your Performing lyrics here',
    newSongBtn: '+ New song',
    connectCloudBtn: 'Connect Cloud Sync',
    connectingCloud: 'Connecting...',
    cloudConnectedLabel: 'Cloud Connected',
    signOut: 'Sign out',
    googleSignInBtn: 'Sign in with Google',
    googleSigningIn: 'Signing in...',
    googleWelcomeTitle: 'Sign in with Google',
    googleWelcomeDesc: 'Sign in with your Google account to view lyrics, save favourites, and download PDFs.',
    googleContinueBtn: 'Continue with Google',
    adminPanelBtn: 'Admin Panel',
    adminLoginBtn: 'Sign in',
    adminLoggingIn: 'Signing in...',
    adminActiveLabel: 'Admin',
    adminWelcomeToast: 'Welcome back, Admin! Owner Admin Panel is now unlocked.',
    userWelcomeToast: (name) => `Welcome, ${name}! Signed in with Google.`,
    adminNotAllowedToast: 'Signed in as user. Admin Panel is restricted to the owner only.',
    adminOnlyDeleteToast: 'Only Admin can delete songs.',
    syncLocalBtn: (count) => `Upload ${count} local`,
    syncing: 'Syncing...',
    backupCopyBtn: 'Backup / Copy',
    restoreBackupBtn: 'Restore backup',
    restoring: 'Restoring...',
    songsCategoryLabel: 'Songs category',
    selectCategoryPlaceholder: '— Select category —',
    optionAllSongs: 'All Songs',
    optionFavourites: 'Favourite Songs',
    searchPlaceholder: 'Search songs or lyrics',
    clearSearch: 'Clear search',
    googleSearchHeading: 'Search by Google',
    googleSearchPlaceholder: 'Enter song name to get lyrics on Google...',
    googleSearchBtn: 'Search',
    googleSearchNoMatchBtn: 'Search on Google',
    adLabel: 'Advertisement',
    adPlaceholderTitle: 'Google AdSense Ad Space',
    adPlaceholderSub: 'Connect your Google AdSense Publisher ID & Slot ID to show live Google ads here.',
    footerAbout: 'About Us',
    footerContact: 'Contact Us',
    footerPrivacy: 'Privacy Policy',
    footerDisclaimer: 'Disclaimer',
    footerRights: 'All rights reserved.',
    selectCategoryHint: 'Select a Songs category above to see songs.',
    showAllQuickLink: 'Show all songs',
    showFavouritesQuickLink: 'Favourite songs',
    songCountLabel: (count) => `${count} ${count === 1 ? 'song' : 'songs'}`,
    noMatchTitle: 'No matching songs found',
    noMatchDesc: 'Try another song name, singer, raga, or lyric line.',
    emptyCategoryTitle: 'No songs in this category yet',
    emptyCategoryDesc: 'Tap "+ New song" above to add lyrics and musical notes.',
    editorAddHeading: 'Naya geet jode',
    editorEditHeading: 'Edit Song',
    fieldSongName: 'Songs name',
    fieldTitlePlaceholder: 'Enter song name...',
    fieldSinger: 'Singer Name',
    fieldSingerPlaceholder: 'e.g., Lata Mangeshkar, Kishore Kumar',
    fieldCategory: 'Songs category',
    fieldRagaGenre: 'Raga , genre',
    fieldSpeed: 'Speed',
    markFavourite: 'Add to Favourite Songs',
    markedFavourite: 'Marked as Favourite',
    fieldHindiLyrics: 'Hindi Lyrics',
    fieldHindiPlaceholder: 'यहाँ हिंदी गीत के बोल लिखें या Google से कॉपी करके पेस्ट करें...',
    editorGoogleLyricsBtn: 'Find Lyrics on Google',
    editorPasteLyricsBtn: 'Paste Lyrics',
    editorClearLyricsBtn: 'Clear',
    editorGoogleHintNeedTitle: 'Enter the song name above first to search lyrics on Google.',
    editorPasteSuccess: 'Lyrics pasted! Tap Submit & Save to save.',
    editorPasteEmpty: 'Clipboard is empty. Copy lyrics from Google first.',
    editorPasteFallback: 'Long-press inside the lyrics box below and tap Paste.',
    fieldEnglishLyrics: 'English Lyrics',
    fieldEnglishPlaceholder: 'Write English lyrics or Romanized Hindi here...',
    fieldNotes: 'Musical Notes & Chords',
    fieldNotesHint: 'Sargam, chords, scale, raag, or taal notes.',
    fieldNotesPlaceholder: "Scale: C Major | Taal: Keherwa\nSa Re Ga Ma Pa Dha Ni Sa'\n[C] Verse line...",
    submitSaveBtn: 'Submit & Save',
    saveChangesBtn: 'Save Changes',
    saving: 'Saving...',
    cancelBtn: 'Cancel',
    readLyrics: 'Open Lyrics',
    unknownSinger: 'Unknown Singer',
    labelHindi: 'Hindi',
    labelEnglish: 'English',
    labelNotes: 'Notes',
    tabAll: 'All',
    tabHindi: 'Hindi',
    tabEnglish: 'English',
    tabNotes: 'Notes',
    copyAll: 'Copy',
    copyHindi: 'Copy Hindi',
    copyEnglish: 'Copy English',
    copyNotes: 'Copy Notes',
    exportPdf: 'PDF',
    creatingPdf: 'PDF...',
    exportTxt: 'TXT',
    edit: 'Edit',
    delete: 'Delete',
    close: 'Close',
    favourite: 'Favourite',
    favourited: 'Favourited',
    updatedLabel: 'Updated',
    noHindiYet: 'No Hindi lyrics added yet.',
    noEnglishYet: 'No English lyrics added yet.',
    noNotesYet: 'No musical notes added yet.',
    deleteModalTitle: 'Delete this song?',
    deleteModalDesc: (title) =>
      `"${title}" and all of its lyrics and musical notes will be permanently removed.`,
    deleteConfirmBtn: 'Delete Song',
    deletingBtn: 'Deleting...',
    matchedIn: 'Matched in',
    matchTitle: 'Songs name',
    matchSinger: 'Singer',
    matchCategory: 'Category',
    matchRaga: 'Raga/Genre',
    matchHindi: 'Hindi lyrics',
    matchEnglish: 'English lyrics',
    matchNotes: 'Musical notes',
    toastSignedIn: 'Connected to Cloud Sync (my-songs-lyrics).',
    toastSignInCancelled: 'Sign-in cancelled.',
    toastSignInError: 'Could not connect Google Cloud Sync.',
    toastUnauthorizedDomain: 'Add this domain in Firebase Authentication → Authorised domains.',
    toastGoogleDisabled: 'Enable Google sign-in in Firebase Authentication → Sign-in method.',
    toastSignedOut: 'Signed out. Using local device songs.',
    toastSignOutError: 'Could not sign out right now.',
    toastImported: (count) => `Synced ${count} ${count === 1 ? 'song' : 'songs'} to cloud.`,
    toastBackupDone: (count) => `Backup file downloaded & copied (${count} songs).`,
    toastBackupEmpty: 'No songs available to back up yet.',
    toastRestoreDone: (count) => `Restored ${count} ${count === 1 ? 'song' : 'songs'} from backup.`,
    toastRestoreError: 'Invalid backup file. Please choose a valid JSON backup.',
    toastSongUpdated: 'Song updated and saved.',
    toastSongSavedCloud: 'Song name, lyrics & category saved to cloud.',
    toastSongSavedLocal: 'Song name, lyrics & category saved.',
    toastFavAdded: 'Added to Favourite Songs.',
    toastFavRemoved: 'Removed from Favourite Songs.',
    toastSongDeleted: (title) => `Deleted "${title}".`,
    toastCopiedAll: 'Lyrics & notes copied.',
    toastCopiedHindi: 'Hindi lyrics copied.',
    toastCopiedEnglish: 'English lyrics copied.',
    toastCopiedNotes: 'Musical notes copied.',
    toastCopyError: 'Could not copy to clipboard.',
    toastTxtDownloaded: 'TXT file downloaded.',
    toastTxtError: 'Could not export TXT.',
    toastPdfDownloaded: 'PDF file downloaded.',
    toastPdfError: 'Could not export PDF.',
    categories: {
      'Wedding Songs': 'Wedding Songs',
      'Birthday songs': 'Birthday songs',
      'Band Party Song': 'Band Party Song',
      'Orchestra Collection': 'Orchestra Collection',
      'Mayra Songs': 'Mayra Songs',
      'Rajasthani Mand': 'Rajasthani Mand',
      'Garba , Dandiya Songs': 'Garba , Dandiya Songs',
      'Jain songs': 'Jain songs',
      'Hindi bhajan': 'Hindi bhajan',
      'Bollywood songs': 'Bollywood songs',
      Qawwali: 'Qawwali',
      'My show playlist': 'My show playlist',
    },
    ragaGenres: {
      Major: 'Major',
      Minor: 'Minor',
      Sarang: 'Sarang',
    },
    speeds: {
      Fast: 'Fast',
      Slow: 'Slow',
      Medium: 'Medium',
    },
  },
  hi: {
    brandName: 'माई सॉन्ग्स लिरिक्स',
    subtitle: 'आपकी परफॉर्मिंग लिरिक्स यहाँ हैं',
    newSongBtn: '+ नया गीत जोड़ें',
    connectCloudBtn: 'क्लाउड सिंक जोड़ें',
    connectingCloud: 'जुड़ रहा है...',
    cloudConnectedLabel: 'क्लाउड जुड़ा है',
    signOut: 'लॉग-आउट',
    googleSignInBtn: 'Google साइन इन',
    googleSigningIn: 'साइन इन...',
    googleWelcomeTitle: 'Google से साइन इन करें',
    googleWelcomeDesc: 'लिरिक्स देखने, पसंदीदा गाने सेव करने और PDF डाउनलोड करने के लिए अपने Google खाते से साइन इन करें।',
    googleContinueBtn: 'Google से जारी रखें',
    adminPanelBtn: 'एडमिन पैनल',
    adminLoginBtn: 'साइन इन',
    adminLoggingIn: 'साइन इन...',
    adminActiveLabel: 'एडमिन',
    adminWelcomeToast: 'स्वागत है, एडमिन! आपका प्राइवेट एडमिन पैनल अनलॉक हो गया है।',
    userWelcomeToast: (name) => `स्वागत है, ${name}! Google से साइन इन हो गया।`,
    adminNotAllowedToast: 'आप यूज़र के रूप में साइन इन हैं। एडमिन पैनल केवल ओनर के लिए है।',
    adminOnlyDeleteToast: 'गाना डिलीट करने की अनुमति केवल एडमिन को है।',
    syncLocalBtn: (count) => `${count} लोकल अपलोड करें`,
    syncing: 'सिंक हो रहा है...',
    backupCopyBtn: 'बैकअप / कॉपी',
    restoreBackupBtn: 'बैकअप रीस्टोर करें',
    restoring: 'रीस्टोर हो रहा है...',
    songsCategoryLabel: 'गाने की कैटेगरी',
    selectCategoryPlaceholder: '— कैटेगरी चुनें —',
    optionAllSongs: 'सभी गाने (All Songs)',
    optionFavourites: 'पसंदीदा गाने (Favourites)',
    searchPlaceholder: 'गाने या लिरिक्स खोजें',
    clearSearch: 'खोज साफ करें',
    googleSearchHeading: 'Search by Google (गूगल पर लिरिक्स खोजें)',
    googleSearchPlaceholder: 'गाने का नाम लिखें, Google पर सीधे लिरिक्स पाएँ...',
    googleSearchBtn: 'खोजें',
    googleSearchNoMatchBtn: 'Google पर लिरिक्स खोजें',
    adLabel: 'विज्ञापन',
    adPlaceholderTitle: 'Google AdSense विज्ञापन स्थान',
    adPlaceholderSub: 'लाइव Google विज्ञापन दिखाने के लिए अपना Google AdSense Publisher ID और Slot ID जोड़ें।',
    footerAbout: 'हमारे बारे में (About Us)',
    footerContact: 'संपर्क करें (Contact Us)',
    footerPrivacy: 'गोपनीयता नीति (Privacy Policy)',
    footerDisclaimer: 'अस्वीकरण (Disclaimer)',
    footerRights: 'सर्वाधिकार सुरक्षित।',
    selectCategoryHint: 'गाने देखने के लिए ऊपर से गाने की कैटेगरी चुनें।',
    showAllQuickLink: 'सभी गाने देखें',
    showFavouritesQuickLink: 'पसंदीदा गाने',
    songCountLabel: (count) => `${count} गाने`,
    noMatchTitle: 'कोई गाना नहीं मिला',
    noMatchDesc: 'कोई दूसरा नाम, गायक, राग या बोल लिखकर खोजें।',
    emptyCategoryTitle: 'इस कैटेगरी में अभी कोई गाना नहीं है',
    emptyCategoryDesc: 'नया गीत और म्यूज़िकल नोट्स जोड़ने के लिए ऊपर "+ नया गीत जोड़ें" दबाएँ।',
    editorAddHeading: 'नया गीत जोड़ें (Naya geet jode)',
    editorEditHeading: 'गीत एडिट करें',
    fieldSongName: 'गाने का नाम (Songs name)',
    fieldTitlePlaceholder: 'गाने का नाम लिखें...',
    fieldSinger: 'गायक का नाम',
    fieldSingerPlaceholder: 'जैसे: लता मंगेशकर, किशोर कुमार',
    fieldCategory: 'गाने की कैटेगरी (Songs category)',
    fieldRagaGenre: 'राग , शैली (Raga , genre)',
    fieldSpeed: 'स्पीड (Speed)',
    markFavourite: 'पसंदीदा गानों में जोड़ें',
    markedFavourite: 'पसंदीदा में शामिल है',
    fieldHindiLyrics: 'हिंदी लिरिक्स',
    fieldHindiPlaceholder: 'यहाँ हिंदी गीत के बोल लिखें या Google से कॉपी करके पेस्ट करें...',
    editorGoogleLyricsBtn: 'Google पर लिरिक्स खोजें',
    editorPasteLyricsBtn: 'सीधे पेस्ट करें',
    editorClearLyricsBtn: 'साफ करें',
    editorGoogleHintNeedTitle: 'Google पर लिरिक्स खोजने के लिए पहले ऊपर गाने का नाम लिखें।',
    editorPasteSuccess: 'लिरिक्स पेस्ट हो गए! अब सबमिट और सेव करें दबाएँ।',
    editorPasteEmpty: 'क्लिपबोर्ड खाली है। पहले Google से लिरिक्स कॉपी करें।',
    editorPasteFallback: 'नीचे लिरिक्स बॉक्स में दबाकर रखें और Paste चुनें।',
    fieldEnglishLyrics: 'इंग्लिश लिरिक्स',
    fieldEnglishPlaceholder: 'यहाँ इंग्लिश लिरिक्स या रोमन हिंदी लिखें...',
    fieldNotes: 'म्यूज़िकल नोट्स और कॉर्ड्स',
    fieldNotesHint: 'सरगम, कॉर्ड्स, स्केल, राग या ताल के नोट्स।',
    fieldNotesPlaceholder: "स्केल: C Major | ताल: कहरवा\nसा रे ग म प ध नि सां\n[C] मुखड़ा...",
    submitSaveBtn: 'सबमिट और सेव करें',
    saveChangesBtn: 'बदलाव सेव करें',
    saving: 'सेव हो रहा है...',
    cancelBtn: 'रद्द करें',
    readLyrics: 'लिरिक्स खोलें',
    unknownSinger: 'अज्ञात गायक',
    labelHindi: 'हिंदी',
    labelEnglish: 'इंग्लिश',
    labelNotes: 'नोट्स',
    tabAll: 'सभी',
    tabHindi: 'हिंदी',
    tabEnglish: 'इंग्लिश',
    tabNotes: 'नोट्स',
    copyAll: 'कॉपी',
    copyHindi: 'हिंदी कॉपी',
    copyEnglish: 'इंग्लिश कॉपी',
    copyNotes: 'नोट्स कॉपी',
    exportPdf: 'PDF',
    creatingPdf: 'PDF...',
    exportTxt: 'TXT',
    edit: 'एडिट',
    delete: 'डिलीट',
    close: 'बंद करें',
    favourite: 'पसंदीदा',
    favourited: 'पसंदीदा है',
    updatedLabel: 'अपडेट:',
    noHindiYet: 'अभी हिंदी लिरिक्स नहीं जोड़े गए हैं।',
    noEnglishYet: 'अभी इंग्लिश लिरिक्स नहीं जोड़े गए हैं।',
    noNotesYet: 'अभी म्यूज़िकल नोट्स नहीं जोड़े गए हैं।',
    deleteModalTitle: 'क्या यह गाना डिलीट करें?',
    deleteModalDesc: (title) =>
      `"${title}" और इसके सभी लिरिक्स व म्यूज़िकल नोट्स हमेशा के लिए हट जाएँगे।`,
    deleteConfirmBtn: 'हाँ, डिलीट करें',
    deletingBtn: 'डिलीट हो रहा है...',
    matchedIn: 'मिला:',
    matchTitle: 'गाने का नाम',
    matchSinger: 'गायक',
    matchCategory: 'कैटेगरी',
    matchRaga: 'राग/शैली',
    matchHindi: 'हिंदी लिरिक्स',
    matchEnglish: 'इंग्लिश लिरिक्स',
    matchNotes: 'म्यूज़िकल नोट्स',
    toastSignedIn: 'क्लाउड सिंक (my-songs-lyrics) से जुड़ गया।',
    toastSignInCancelled: 'लॉग-इन रद्द किया गया।',
    toastSignInError: 'क्लाउड सिंक से नहीं जुड़ सका।',
    toastUnauthorizedDomain: 'इस डोमेन को Firebase Authentication → Authorised domains में जोड़ें।',
    toastGoogleDisabled: 'Firebase Authentication → Sign-in method में Google चालू करें।',
    toastSignedOut: 'लॉग-आउट हो गया। लोकल गाने चालू हैं।',
    toastSignOutError: 'अभी लॉग-आउट नहीं हो सका।',
    toastImported: (count) => `${count} गाने क्लाउड में सिंक हो गए।`,
    toastBackupDone: (count) => `बैकअप डाउनलोड और कॉपी हो गया (${count} गाने)।`,
    toastBackupEmpty: 'बैकअप लेने के लिए अभी कोई गाना नहीं है।',
    toastRestoreDone: (count) => `बैकअप से ${count} गाने रीस्टोर हो गए।`,
    toastRestoreError: 'गलत बैकअप फ़ाइल। कृपया सही JSON बैकअप चुनें।',
    toastSongUpdated: 'गाना अपडेट होकर सेव हो गया।',
    toastSongSavedCloud: 'गाने का नाम, लिरिक्स और कैटेगरी क्लाउड में सेव हो गए।',
    toastSongSavedLocal: 'गाने का नाम, लिरिक्स और कैटेगरी सेव हो गए।',
    toastFavAdded: 'पसंदीदा गानों में जोड़ा गया।',
    toastFavRemoved: 'पसंदीदा गानों से हटाया गया।',
    toastSongDeleted: (title) => `"${title}" डिलीट हो गया।`,
    toastCopiedAll: 'लिरिक्स और नोट्स कॉपी हो गए।',
    toastCopiedHindi: 'हिंदी लिरिक्स कॉपी हो गए।',
    toastCopiedEnglish: 'इंग्लिश लिरिक्स कॉपी हो गए।',
    toastCopiedNotes: 'म्यूज़िकल नोट्स कॉपी हो गए।',
    toastCopyError: 'क्लिपबोर्ड पर कॉपी नहीं हो सका।',
    toastTxtDownloaded: 'TXT फ़ाइल डाउनलोड हो गई।',
    toastTxtError: 'TXT एक्सपोर्ट नहीं हो सका।',
    toastPdfDownloaded: 'PDF फ़ाइल डाउनलोड हो गई।',
    toastPdfError: 'PDF एक्सपोर्ट नहीं हो सका।',
    categories: {
      'Wedding Songs': 'वेडिंग सॉन्ग्स (Wedding Songs)',
      'Birthday songs': 'बर्थडे सॉन्ग्स (Birthday songs)',
      'Band Party Song': 'बैंड पार्टी सॉन्ग (Band Party Song)',
      'Orchestra Collection': 'ऑर्केस्ट्रा कलेक्शन (Orchestra Collection)',
      'Mayra Songs': 'मायरा सॉन्ग्स (Mayra Songs)',
      'Rajasthani Mand': 'राजस्थानी मांड (Rajasthani Mand)',
      'Garba , Dandiya Songs': 'गरबा, डांडिया सॉन्ग्स (Garba , Dandiya)',
      'Jain songs': 'जैन भजन/गीत (Jain songs)',
      'Hindi bhajan': 'हिंदी भजन (Hindi bhajan)',
      'Bollywood songs': 'बॉलीवुड सॉन्ग्स (Bollywood songs)',
      Qawwali: 'क़व्वाली (Qawwali)',
      'My show playlist': 'माई शो प्लेलिस्ट (My show playlist)',
    },
    ragaGenres: {
      Major: 'मेजर (Major)',
      Minor: 'माइनर (Minor)',
      Sarang: 'सारंग (Sarang)',
    },
    speeds: {
      Fast: 'फ़ास्ट (Fast)',
      Slow: 'स्लो (Slow)',
      Medium: 'मीडियम (Medium)',
    },
  },
};

const LANG_STORAGE_KEY = 'my_songs_lyrics_lang_v1';

export function loadSavedLanguage(): AppLanguage {
  try {
    const saved = window.localStorage.getItem(LANG_STORAGE_KEY);
    return saved === 'hi' ? 'hi' : 'en';
  } catch {
    return 'en';
  }
}

export function saveLanguage(lang: AppLanguage): void {
  try {
    window.localStorage.setItem(LANG_STORAGE_KEY, lang);
  } catch {
    // Ignore storage quota errors
  }
}
