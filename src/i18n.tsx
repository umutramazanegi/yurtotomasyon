import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';

export type Lang = 'tr' | 'en' | 'ar' | 'de' | 'ru';

export const LANGS: { code: Lang; label: string; flag: string }[] = [
  { code: 'tr', label: 'TÃ¼rkÃ§e', flag: 'ğŸ‡¹ğŸ‡·' },
  { code: 'en', label: 'English', flag: 'ğŸ‡¬ğŸ‡§' },
  { code: 'ar', label: 'Ø§Ù„Ø¹Ø±Ø¨ÙŠØ©', flag: 'ğŸ‡¸ğŸ‡¦' },
  { code: 'de', label: 'Deutsch', flag: 'ğŸ‡©ğŸ‡ª' },
  { code: 'ru', label: 'Ğ ÑƒÑÑĞºĞ¸Ğ¹', flag: 'ğŸ‡·ğŸ‡º' },
];

type Dict = Record<string, string>;

const tr: Dict = {
  'nav.features': 'Ã–zellikler', 'nav.modules': 'ModÃ¼ller', 'nav.pricing': 'Paketler', 'nav.faq': 'SSS', 'nav.contact': 'Ä°letiÅŸim',
  'nav.login': 'GiriÅŸ Yap', 'nav.trial': 'Ãœcretsiz Dene', 'nav.super': 'SÃ¼per Admin',
  'hero.badge': 'Apart ve yurt iÅŸletmeleri iÃ§in tek panel',
  'hero.title1': 'Defteri bÄ±rakÄ±n,', 'hero.title2': 'iÅŸletmenizi tek ekrandan yÃ¶netin.',
  'hero.subtitle': 'Oda ve yatak doluluÄŸu, taksitler, giriÅŸ-Ã§Ä±kÄ±ÅŸ kayÄ±tlarÄ±, bakÄ±m talepleri ve raporlar. DaÄŸÄ±nÄ±k tablolar yerine sakin, okunur bir Ã§alÄ±ÅŸma alanÄ±.',
  'hero.cta1': '7 gÃ¼n Ã¼cretsiz baÅŸla', 'hero.cta2': 'NasÄ±l Ã§alÄ±ÅŸÄ±r?',
  'hero.stat1': 'YÃ¶netilen yatak', 'hero.stat1v': '12.000+', 'hero.stat2': 'Kurulum sÃ¼resi', 'hero.stat2v': '10 dk', 'hero.stat3': 'Veri gÃ¼venliÄŸi', 'hero.stat3v': 'KVKK uyumlu',
  'preview.title': 'Doluluk HaritasÄ±', 'preview.occupancy': 'Dolu yatak', 'preview.empty': 'BoÅŸ yatak', 'preview.reserved': 'Rezerve',
  'preview.payments': 'Taksit Ã–zeti', 'preview.collected': 'Tahsil edilen', 'preview.pending': 'Bekleyen', 'preview.overdue': 'Geciken',
  'modules.title': 'Ä°ÅŸletmenizin ihtiyacÄ± olan her modÃ¼l', 'modules.subtitle': 'Yeni bir sisteme alÄ±ÅŸmak zorunda kalmadan, gÃ¼nlÃ¼k iÅŸinizi tek akÄ±ÅŸta toplayÄ±n.',
  'm1.title': 'Oda, kat ve yatak haritasÄ±', 'm1.desc': 'Blok ve kat bazÄ±nda doluluk durumunu renklerle gÃ¶rÃ¼n, boÅŸ yataÄŸa tek tÄ±kla yerleÅŸtirin.',
  'm2.title': 'KayÄ±t ve dijital sÃ¶zleÅŸme', 'm2.desc': 'Kimlik, veli ve acil durum bilgilerini kaydedin; barÄ±nma sÃ¶zleÅŸmesini PDF olarak Ã¼retin.',
  'm3.title': 'Taksit ve tahsilat takibi', 'm3.desc': 'Konaklama Ã¼cretini taksitlere bÃ¶lÃ¼n, Ã¶denen ve geciken tutarlarÄ± izleyin, makbuz kesin.',
  'm4.title': 'WhatsApp ve SMS hatÄ±rlatma', 'm4.desc': 'Vadesi yaklaÅŸan taksitler iÃ§in Ã¶ÄŸrenciye veya veliye tek tÄ±kla hazÄ±r mesaj gÃ¶nderin.',
  'm5.title': 'ArÄ±za, bakÄ±m ve demirbaÅŸ', 'm5.desc': 'Oda arÄ±zalarÄ±nÄ±, bakÄ±m taleplerini ve demirbaÅŸ zimmetlerini aynÄ± yerden yÃ¶netin.',
  'm6.title': 'GiriÅŸ-Ã§Ä±kÄ±ÅŸ ve izin takibi', 'm6.desc': 'Hafta sonu izinlerini, giriÅŸ-Ã§Ä±kÄ±ÅŸ saatlerini ve geÃ§ giriÅŸleri gÃ¼venlik ekranÄ±ndan kaydedin.',
  'm7.title': 'Kasa, gelir-gider ve rapor', 'm7.desc': 'AylÄ±k tahsilatÄ±, giderleri, net kÃ¢rÄ± ve doluluk oranÄ±nÄ± grafiklerle gÃ¶rÃ¼n, Excelâ€™e aktarÄ±n.',
  'm8.title': 'Personel ve yetki yÃ¶netimi', 'm8.desc': 'MÃ¼dÃ¼r, muhasebe, danÄ±ÅŸma ve teknik personel iÃ§in rol bazlÄ± eriÅŸim tanÄ±mlayÄ±n.',
  'board.badge': 'Sakinler için canlı pano', 'board.title': 'Duyurular ve yemek listesi tek ekranda, giriş gerekmez', 'board.subtitle': 'Tesis panosu; güncel duyuruları ve haftalık yemek listesini sakinlerle paylaşmanın en kolay yolu. Bağlantıyı gönder, kiosk ekranına koy, dilediğin an güncelle.', 'board.f1': 'Yayınlanan duyurular', 'board.f1d': 'Oluşturduğun duyurular onay bekletmeden panoya düşer; düzenle veya pasife al.', 'board.f2': 'Haftalık yemek listesi', 'board.f2d': 'Menüyü panelden düzenle; pano anında güncellenir, sakinler hep günceli görür.', 'board.f3': 'Girişsiz paylaşılabilir', 'board.f3d': 'İşletme koduna özel bağlantı ile sakinler giriş yapmadan pano ve menüyü görür.', 'board.cta': 'Örnek panoyu gör', 'board.previewTitle': 'Tesis Panosu', 'board.previewAnn': 'Duyurular', 'board.previewMenu': 'Haftalık Yemek Listesi', 'board.sampleAnn': 'Su kesintisi hakkında', 'board.sampleAnnBody': 'Yarın 10:00–12:00 arası A Blok su kesintisi yaşanacaktır.',
  'pricing.title': 'Ä°ÅŸletmenizin boyutuna gÃ¶re paket', 'pricing.subtitle': 'Ã–nce 7 gÃ¼n Ã¼cretsiz deneyin. Devam etmek isterseniz size uygun paketi birlikte seÃ§elim.',
  'pricing.popular': 'En Ã§ok tercih edilen', 'pricing.trial': 'Deneme', 'pricing.monthly': 'AylÄ±k', 'pricing.quarterly': '3 AylÄ±k', 'pricing.semiannual': '6 AylÄ±k', 'pricing.yearly': 'YÄ±llÄ±k',
  'pricing.days': 'gÃ¼n', 'pricing.beds': 'yatak', 'pricing.branches': 'ÅŸube', 'pricing.unlimited': 'SÄ±nÄ±rsÄ±z',
  'pricing.trialBtn': 'Ãœcretsiz baÅŸla', 'pricing.contactBtn': 'WhatsAppâ€™tan bilgi al', 'pricing.note': 'Fiyat ve Ã¶deme planÄ± iÃ§in WhatsApp Ã¼zerinden bize ulaÅŸÄ±n.',
  'about.title': 'HakkÄ±mÄ±zda', 'contact.title': 'Ä°letiÅŸim', 'contact.hours': 'Ã‡alÄ±ÅŸma saatleri', 'contact.address': 'Adres', 'contact.email': 'E-posta', 'contact.phone': 'Telefon', 'contact.whatsapp': 'WhatsApp',
  'faq.title': 'SÄ±k sorulan sorular',
  'faq.q1': 'Kurulum ne kadar sÃ¼rer?', 'faq.a1': 'KayÄ±t olduktan sonra panel hazÄ±rdÄ±r. Oda ve bloklarÄ±nÄ±zÄ± girip aynÄ± gÃ¼n kullanmaya baÅŸlayabilirsiniz.',
  'faq.q2': 'Deneme sÃ¼resinde kart bilgisi istiyor musunuz?', 'faq.a2': 'HayÄ±r. 7 gÃ¼nlÃ¼k deneme iÃ§in kart bilgisi istemiyoruz; deneme sonunda devam etmek isterseniz bizimle iletiÅŸime geÃ§ersiniz.',
  'faq.q3': 'Verilerim nerede tutuluyor?', 'faq.a3': 'Veriler kendi sunucumuzda, iÅŸletmenize ayrÄ±lmÄ±ÅŸ izole bir alanda tutulur. Her iÅŸletme yalnÄ±zca kendi kayÄ±tlarÄ±nÄ± gÃ¶rÃ¼r.',
  'faq.q4': 'Mevcut kayÄ±tlarÄ±mÄ±zÄ± taÅŸÄ±yabilir miyiz?', 'faq.a4': 'Excel listelerinizi bize iletin; kurulum sÄ±rasÄ±nda Ã¶ÄŸrenci ve oda kayÄ±tlarÄ±nÄ±zÄ± birlikte iÃ§eri aktaralÄ±m.',
  'faq.q5': 'Fatura ve sÃ¶zleÅŸme Ã§Ä±ktÄ±sÄ± alabilir miyiz?', 'faq.a5': 'Evet. BarÄ±nma sÃ¶zleÅŸmesi ve tahsilat makbuzu panelden PDF olarak indirilebilir.',
  'cta.title': 'BugÃ¼n baÅŸlayÄ±n, yarÄ±n dÃ¼zenli Ã§alÄ±ÅŸÄ±n.', 'cta.subtitle': '7 gÃ¼n Ã¼cretsiz deneme. Kart bilgisi yok, taahhÃ¼t yok.', 'cta.button': 'Ãœcretsiz hesap oluÅŸtur',
  'footer.tagline': 'Apart ve yurt iÅŸletmeleri iÃ§in sakin, okunur bir yÃ¶netim paneli.', 'footer.product': 'ÃœrÃ¼n', 'footer.legal': 'Yasal', 'footer.contact': 'Ä°letiÅŸim',
  'footer.rights': 'TÃ¼m haklarÄ± saklÄ±dÄ±r.', 'footer.cookies': 'Ã‡erez AyarlarÄ±', 'footer.kvkk': 'KVKK AydÄ±nlatma Metni', 'footer.privacy': 'Gizlilik PolitikasÄ±', 'footer.terms': 'KullanÄ±m KoÅŸullarÄ±', 'footer.cookiePolicy': 'Ã‡erez PolitikasÄ±',
  'auth.loginTitle': 'Tekrar hoÅŸ geldiniz', 'auth.loginSubtitle': 'Ä°ÅŸletme panelinize giriÅŸ yapÄ±n.', 'auth.identifier': 'KullanÄ±cÄ± adÄ± veya e-posta', 'auth.password': 'Åifre',
  'auth.loginBtn': 'GiriÅŸ yap', 'auth.noAccount': 'HesabÄ±nÄ±z yok mu?', 'auth.register': 'Ãœcretsiz deneyin', 'auth.show': 'GÃ¶ster', 'auth.hide': 'Gizle',
  'auth.story': 'BarÄ±nma iÅŸletmesini dijitalleÅŸtirin', 'auth.storyDesc': 'Doluluk, tahsilat ve giriÅŸ-Ã§Ä±kÄ±ÅŸ kayÄ±tlarÄ±nÄ± tek ekranda gÃ¶rÃ¼n. Verileriniz iÅŸletmenize Ã¶zel ve izole tutulur.', 'auth.security': 'Verileriniz iÅŸletmenize Ã¶zel izole alanda saklanÄ±r.',
  'register.title': '7 gÃ¼n Ã¼cretsiz deneyin', 'register.subtitle': 'Kart bilgisi istemiyoruz. HesabÄ±nÄ±zÄ± oluÅŸturun, panel aynÄ± gÃ¼n hazÄ±r.', 'register.business': 'Ä°ÅŸletme adÄ±', 'register.username': 'KullanÄ±cÄ± adÄ±', 'register.email': 'E-posta', 'register.phone': 'Telefon', 'register.city': 'Åehir', 'register.password': 'Åifre', 'register.kvkk': 'KVKK AydÄ±nlatma Metniâ€™ni okudum ve onaylÄ±yorum.', 'register.submit': 'HesabÄ± oluÅŸtur', 'register.haveAccount': 'Zaten hesabÄ±nÄ±z var mÄ±?', 'register.login': 'GiriÅŸ yap',
  'cookie.text': 'Oturum ve gÃ¼venlik iÃ§in zorunlu Ã§erezler kullanÄ±yoruz. OnayÄ±nÄ±zla deneyimi iyileÅŸtiren analitik Ã§erezlere de izin verebilirsiniz.', 'cookie.accept': 'TÃ¼mÃ¼nÃ¼ kabul et', 'cookie.essential': 'Sadece zorunlu Ã§erezler', 'cookie.settings': 'Ã‡erez ayarlarÄ±',
  'legal.back': 'Anasayfaya dÃ¶n', 'legal.binding': 'Yasal metnin baÄŸlayÄ±cÄ± sÃ¼rÃ¼mÃ¼ TÃ¼rkÃ§eâ€™dir.', 'legal.kvkk': 'KVKK AydÄ±nlatma Metni', 'legal.cookie': 'Ã‡erez PolitikasÄ±', 'legal.privacy': 'Gizlilik PolitikasÄ±', 'legal.terms': 'KullanÄ±m KoÅŸullarÄ±',
  'common.loading': 'YÃ¼kleniyorâ€¦', 'common.error': 'Bir ÅŸeyler ters gitti.', 'common.backHome': 'Anasayfa',
};

const en: Dict = {
  'nav.features': 'Features', 'nav.modules': 'Modules', 'nav.pricing': 'Plans', 'nav.faq': 'FAQ', 'nav.contact': 'Contact',
  'nav.login': 'Sign in', 'nav.trial': 'Start free', 'nav.super': 'Super Admin',
  'hero.badge': 'One panel for dormitory and residence operators',
  'hero.title1': 'Put the spreadsheets away.', 'hero.title2': 'Run your property from one screen.',
  'hero.subtitle': 'Bed occupancy, instalments, check-in records, maintenance requests and reports. A calm, readable workspace instead of scattered tables.',
  'hero.cta1': 'Start 7 days free', 'hero.cta2': 'How it works',
  'hero.stat1': 'Managed beds', 'hero.stat1v': '12,000+', 'hero.stat2': 'Setup time', 'hero.stat2v': '10 min', 'hero.stat3': 'Data security', 'hero.stat3v': 'GDPR ready',
  'preview.title': 'Occupancy map', 'preview.occupancy': 'Occupied', 'preview.empty': 'Available', 'preview.reserved': 'Reserved',
  'preview.payments': 'Instalment summary', 'preview.collected': 'Collected', 'preview.pending': 'Pending', 'preview.overdue': 'Overdue',
  'modules.title': 'Every module your property needs', 'modules.subtitle': 'Bring your daily work into one flow without learning a new system.',
  'm1.title': 'Room, floor and bed map', 'm1.desc': 'See occupancy by block and floor, assign an available bed in one click.',
  'm2.title': 'Registration and digital contract', 'm2.desc': 'Store identity, guardian and emergency details; generate the housing contract as PDF.',
  'm3.title': 'Instalments and collection', 'm3.desc': 'Split the accommodation fee into instalments, track paid and overdue amounts, issue receipts.',
  'm4.title': 'WhatsApp and SMS reminders', 'm4.desc': 'Send a ready-made message to the student or guardian for upcoming instalments in one click.',
  'm5.title': 'Faults, maintenance and assets', 'm5.desc': 'Manage room faults, maintenance requests and assigned assets in one place.',
  'm6.title': 'Check-in, check-out and leave', 'm6.desc': 'Record weekend leave, entry and exit times and late arrivals from the security screen.',
  'm7.title': 'Cash, income and reports', 'm7.desc': 'See monthly collections, expenses, net profit and occupancy as charts, export to Excel.',
  'm8.title': 'Staff and permissions', 'm8.desc': 'Define role-based access for the manager, accounting, reception and technical staff.',
  'board.badge': 'A live board for residents', 'board.title': 'Announcements and the weekly menu on one screen, no login', 'board.subtitle': 'The residence board is the simplest way to share current announcements and the weekly menu with residents. Send the link, put it on a kiosk screen, update anytime.', 'board.f1': 'Published announcements', 'board.f1d': 'Announcements you write appear on the board instantly; edit or unpublish in a click.', 'board.f2': 'Weekly meal menu', 'board.f2d': 'Edit the menu from the panel; the board updates at once so residents always see the latest.', 'board.f3': 'Shareable without login', 'board.f3d': 'A business-code link lets residents view the board and menu without signing in.', 'board.cta': 'See a sample board', 'board.previewTitle': 'Residence Board', 'board.previewAnn': 'Announcements', 'board.previewMenu': 'Weekly Menu', 'board.sampleAnn': 'About the water outage', 'board.sampleAnnBody': 'Block A will have a water outage tomorrow from 10:00 to 12:00.',
  'pricing.title': 'A plan that fits your property', 'pricing.subtitle': 'Try it free for 7 days. If it fits, we will pick the right plan together.',
  'pricing.popular': 'Most chosen', 'pricing.trial': 'Trial', 'pricing.monthly': 'Monthly', 'pricing.quarterly': '3 Months', 'pricing.semiannual': '6 Months', 'pricing.yearly': 'Yearly',
  'pricing.days': 'days', 'pricing.beds': 'beds', 'pricing.branches': 'branches', 'pricing.unlimited': 'Unlimited',
  'pricing.trialBtn': 'Start free', 'pricing.contactBtn': 'Ask on WhatsApp', 'pricing.note': 'Message us on WhatsApp for pricing and payment terms.',
  'about.title': 'About us', 'contact.title': 'Contact', 'contact.hours': 'Working hours', 'contact.address': 'Address', 'contact.email': 'Email', 'contact.phone': 'Phone', 'contact.whatsapp': 'WhatsApp',
  'faq.title': 'Frequently asked questions',
  'faq.q1': 'How long does setup take?', 'faq.a1': 'The panel is ready once you register. Add your rooms and blocks and start using it the same day.',
  'faq.q2': 'Do you require card details for the trial?', 'faq.a2': 'No. The 7-day trial needs no card. If you want to continue, just contact us.',
  'faq.q3': 'Where is my data stored?', 'faq.a3': 'Data lives on our own server, in an isolated space reserved for your property. Each property only sees its own records.',
  'faq.q4': 'Can we migrate existing records?', 'faq.a4': 'Send us your Excel lists; during setup we will import your student and room records together.',
  'faq.q5': 'Can we print invoices and contracts?', 'faq.a5': 'Yes. Housing contracts and collection receipts can be downloaded as PDF from the panel.',
  'cta.title': 'Start today, work calmly tomorrow.', 'cta.subtitle': '7 days free. No card, no commitment.', 'cta.button': 'Create a free account',
  'footer.tagline': 'A calm, readable management panel for dormitory and residence operators.', 'footer.product': 'Product', 'footer.legal': 'Legal', 'footer.contact': 'Contact',
  'footer.rights': 'All rights reserved.', 'footer.cookies': 'Cookie Settings', 'footer.kvkk': 'Data Protection Notice', 'footer.privacy': 'Privacy Policy', 'footer.terms': 'Terms of Use', 'footer.cookiePolicy': 'Cookie Policy',
  'auth.loginTitle': 'Welcome back', 'auth.loginSubtitle': 'Sign in to your property panel.', 'auth.identifier': 'Username or email', 'auth.password': 'Password',
  'auth.loginBtn': 'Sign in', 'auth.noAccount': 'No account yet?', 'auth.register': 'Try for free', 'auth.show': 'Show', 'auth.hide': 'Hide',
  'auth.story': 'Bring your residence online', 'auth.storyDesc': 'See occupancy, collections and check-in records on one screen. Your data stays isolated for your property.', 'auth.security': 'Your data is stored in an isolated workspace reserved for your property.',
  'register.title': 'Try 7 days free', 'register.subtitle': 'No card required. Create your account and the panel is ready the same day.', 'register.business': 'Business name', 'register.username': 'Username', 'register.email': 'Email', 'register.phone': 'Phone', 'register.city': 'City', 'register.password': 'Password', 'register.kvkk': 'I have read and accept the Data Protection Notice.', 'register.submit': 'Create account', 'register.haveAccount': 'Already have an account?', 'register.login': 'Sign in',
  'cookie.text': 'We use essential cookies for session and security. With your consent we may also use analytics cookies that improve the experience.', 'cookie.accept': 'Accept all', 'cookie.essential': 'Essential only', 'cookie.settings': 'Cookie settings',
  'legal.back': 'Back to home', 'legal.binding': 'The binding version of the legal text is in Turkish.', 'legal.kvkk': 'Data Protection Notice', 'legal.cookie': 'Cookie Policy', 'legal.privacy': 'Privacy Policy', 'legal.terms': 'Terms of Use',
  'common.loading': 'Loadingâ€¦', 'common.error': 'Something went wrong.', 'common.backHome': 'Home',
};

const de: Dict = {
  'nav.features': 'Funktionen', 'nav.modules': 'Module', 'nav.pricing': 'Pakete', 'nav.faq': 'FAQ', 'nav.contact': 'Kontakt',
  'nav.login': 'Anmelden', 'nav.trial': 'Kostenlos testen', 'nav.super': 'Super-Admin',
  'hero.badge': 'Ein Panel fÃ¼r Wohnheime und Apartments',
  'hero.title1': 'Tabellen beiseite.', 'hero.title2': 'Verwalten Sie Ihren Betrieb auf einem Bildschirm.',
  'hero.subtitle': 'Belegung, Raten, Ein- und AusgÃ¤nge, Wartungsanfragen und Berichte. Ein ruhiger, lesbarer Arbeitsbereich statt verstreuter Tabellen.',
  'hero.cta1': '7 Tage kostenlos', 'hero.cta2': 'So funktioniert es',
  'hero.stat1': 'Verwaltete Betten', 'hero.stat1v': '12.000+', 'hero.stat2': 'Einrichtung', 'hero.stat2v': '10 Min.', 'hero.stat3': 'Datensicherheit', 'hero.stat3v': 'DSGVO-konform',
  'preview.title': 'Belegungskarte', 'preview.occupancy': 'Belegt', 'preview.empty': 'Frei', 'preview.reserved': 'Reserviert',
  'preview.payments': 'RatenÃ¼bersicht', 'preview.collected': 'Eingezogen', 'preview.pending': 'Offen', 'preview.overdue': 'ÃœberfÃ¤llig',
  'modules.title': 'Alle Module, die Ihr Betrieb braucht', 'modules.subtitle': 'Bringen Sie Ihre tÃ¤gliche Arbeit in einen Ablauf, ohne ein neues System zu lernen.',
  'm1.title': 'Zimmer-, Etagen- und Bettkarte', 'm1.desc': 'Sehen Sie die Belegung nach Block und Etage und weisen Sie ein freies Bett mit einem Klick zu.',
  'm2.title': 'Anmeldung und digitaler Vertrag', 'm2.desc': 'Speichern Sie Ausweis-, Erziehungsberechtigten- und Notfalldaten; erstellen Sie den Wohnvertrag als PDF.',
  'm3.title': 'Raten und Zahlungseingang', 'm3.desc': 'Teilen Sie die UnterkunftsgebÃ¼hr in Raten, verfolgen Sie bezahlte und Ã¼berfÃ¤llige BetrÃ¤ge und erstellen Sie Quittungen.',
  'm4.title': 'WhatsApp- und SMS-Erinnerungen', 'm4.desc': 'Senden Sie mit einem Klick eine fertige Nachricht an Studierende oder Erziehungsberechtigte.',
  'm5.title': 'StÃ¶rungen, Wartung und Inventar', 'm5.desc': 'Verwalten Sie ZimmerstÃ¶rungen, Wartungsanfragen und zugewiesenes Inventar an einem Ort.',
  'm6.title': 'Ein-, Ausgang und Beurlaubung', 'm6.desc': 'Erfassen Sie Wochenendurlaub, Ein- und Ausgangszeiten und VerspÃ¤tungen am Sicherheitsbildschirm.',
  'm7.title': 'Kasse, Einnahmen und Berichte', 'm7.desc': 'Sehen Sie Einzahlungen, Ausgaben, Nettogewinn und Belegung als Diagramme und exportieren Sie nach Excel.',
  'm8.title': 'Personal und Berechtigungen', 'm8.desc': 'Definieren Sie rollenbasierte Zugriffe fÃ¼r Leitung, Buchhaltung, Empfang und Technik.',
  'board.badge': 'Eine Live-Tafel für Bewohner', 'board.title': 'Mitteilungen und Wochenmenü auf einem Bildschirm, ohne Anmeldung', 'board.subtitle': 'Die Betriebstafel ist der einfachste Weg, aktuelle Mitteilungen und das Wochenmenü mit Bewohnern zu teilen. Link senden, auf einen Kiosk-Bildschirm legen, jederzeit aktualisieren.', 'board.f1': 'Veröffentlichte Mitteilungen', 'board.f1d': 'Mitteilungen erscheinen sofort auf der Tafel; mit einem Klick bearbeiten oder ausblenden.', 'board.f2': 'Wochenmenü', 'board.f2d': 'Menü im Panel bearbeiten; die Tafel aktualisiert sich sofort, Bewohner sehen immer das Neueste.', 'board.f3': 'Ohne Anmeldung teilbar', 'board.f3d': 'Ein Link mit Betriebscode zeigt Bewohnern Tafel und Menü ohne Anmeldung.', 'board.cta': 'Beispieltafel ansehen', 'board.previewTitle': 'Betriebstafel', 'board.previewAnn': 'Mitteilungen', 'board.previewMenu': 'Wochenmenü', 'board.sampleAnn': 'Zur Wasserabschaltung', 'board.sampleAnnBody': 'Block A hat morgen von 10:00 bis 12:00 Uhr kein Wasser.',
  'pricing.title': 'Ein Paket, das zu Ihrem Betrieb passt', 'pricing.subtitle': 'Testen Sie 7 Tage kostenlos. Wenn es passt, wÃ¤hlen wir gemeinsam das richtige Paket.',
  'pricing.popular': 'Am hÃ¤ufigsten gewÃ¤hlt', 'pricing.trial': 'Test', 'pricing.monthly': 'Monatlich', 'pricing.quarterly': '3 Monate', 'pricing.semiannual': '6 Monate', 'pricing.yearly': 'JÃ¤hrlich',
  'pricing.days': 'Tage', 'pricing.beds': 'Betten', 'pricing.branches': 'Standorte', 'pricing.unlimited': 'Unbegrenzt',
  'pricing.trialBtn': 'Kostenlos starten', 'pricing.contactBtn': 'Auf WhatsApp fragen', 'pricing.note': 'Kontaktieren Sie uns per WhatsApp fÃ¼r Preise und Zahlungsbedingungen.',
  'about.title': 'Ãœber uns', 'contact.title': 'Kontakt', 'contact.hours': 'Arbeitszeiten', 'contact.address': 'Adresse', 'contact.email': 'E-Mail', 'contact.phone': 'Telefon', 'contact.whatsapp': 'WhatsApp',
  'faq.title': 'HÃ¤ufige Fragen',
  'faq.q1': 'Wie lange dauert die Einrichtung?', 'faq.a1': 'Das Panel ist nach der Registrierung bereit. Tragen Sie Zimmer und BlÃ¶cke ein und starten Sie noch am selben Tag.',
  'faq.q2': 'Brauche ich Kartendaten fÃ¼r die Testphase?', 'faq.a2': 'Nein. FÃ¼r die 7-tÃ¤gige Testphase sind keine Kartendaten nÃ¶tig. Wenn es passt, melden Sie sich einfach bei uns.',
  'faq.q3': 'Wo liegen meine Daten?', 'faq.a3': 'Die Daten liegen auf unserem eigenen Server in einem isolierten Bereich fÃ¼r Ihren Betrieb. Jeder Betrieb sieht nur seine eigenen DatensÃ¤tze.',
  'faq.q4': 'KÃ¶nnen bestehende Daten Ã¼bernommen werden?', 'faq.a4': 'Senden Sie uns Ihre Excel-Listen; bei der Einrichtung importieren wir Studierenden- und ZimmereintrÃ¤ge gemeinsam.',
  'faq.q5': 'KÃ¶nnen Rechnungen und VertrÃ¤ge gedruckt werden?', 'faq.a5': 'Ja. WohnvertrÃ¤ge und Quittungen lassen sich im Panel als PDF herunterladen.',
  'cta.title': 'Heute starten, morgen ruhig arbeiten.', 'cta.subtitle': '7 Tage kostenlos. Keine Karte, keine Bindung.', 'cta.button': 'Kostenloses Konto erstellen',
  'footer.tagline': 'Ein ruhiges, lesbares Verwaltungspanel fÃ¼r Wohnheime und Apartments.', 'footer.product': 'Produkt', 'footer.legal': 'Rechtliches', 'footer.contact': 'Kontakt',
  'footer.rights': 'Alle Rechte vorbehalten.', 'footer.cookies': 'Cookie-Einstellungen', 'footer.kvkk': 'Datenschutzhinweis', 'footer.privacy': 'DatenschutzerklÃ¤rung', 'footer.terms': 'Nutzungsbedingungen', 'footer.cookiePolicy': 'Cookie-Richtlinie',
  'auth.loginTitle': 'Willkommen zurÃ¼ck', 'auth.loginSubtitle': 'Melden Sie sich in Ihrem Betriebspanel an.', 'auth.identifier': 'Benutzername oder E-Mail', 'auth.password': 'Passwort',
  'auth.loginBtn': 'Anmelden', 'auth.noAccount': 'Noch kein Konto?', 'auth.register': 'Kostenlos testen', 'auth.show': 'Zeigen', 'auth.hide': 'Verbergen',
  'auth.story': 'Machen Sie Ihren Betrieb digital', 'auth.storyDesc': 'Sehen Sie Belegung, Zahlungen und Ein-/AusgÃ¤nge auf einem Bildschirm. Ihre Daten bleiben fÃ¼r Ihren Betrieb isoliert.', 'auth.security': 'Ihre Daten werden in einem isolierten Bereich fÃ¼r Ihren Betrieb gespeichert.',
  'register.title': '7 Tage kostenlos testen', 'register.subtitle': 'Keine Karte nÃ¶tig. Konto erstellen, Panel ist am selben Tag bereit.', 'register.business': 'Betriebsname', 'register.username': 'Benutzername', 'register.email': 'E-Mail', 'register.phone': 'Telefon', 'register.city': 'Stadt', 'register.password': 'Passwort', 'register.kvkk': 'Ich habe den Datenschutzhinweis gelesen und akzeptiere ihn.', 'register.submit': 'Konto erstellen', 'register.haveAccount': 'Sie haben bereits ein Konto?', 'register.login': 'Anmelden',
  'cookie.text': 'Wir nutzen notwendige Cookies fÃ¼r Sitzung und Sicherheit. Mit Ihrer Zustimmung kÃ¶nnen auch Analyse-Cookies die Erfahrung verbessern.', 'cookie.accept': 'Alle akzeptieren', 'cookie.essential': 'Nur notwendige', 'cookie.settings': 'Cookie-Einstellungen',
  'legal.back': 'Zur Startseite', 'legal.binding': 'Die verbindliche Fassung der Rechtstexte ist TÃ¼rkisch.', 'legal.kvkk': 'Datenschutzhinweis', 'legal.cookie': 'Cookie-Richtlinie', 'legal.privacy': 'DatenschutzerklÃ¤rung', 'legal.terms': 'Nutzungsbedingungen',
  'common.loading': 'Wird geladenâ€¦', 'common.error': 'Etwas ist schiefgelaufen.', 'common.backHome': 'Startseite',
};

const ar: Dict = {
  'nav.features': 'Ø§Ù„Ù…ÙŠØ²Ø§Øª', 'nav.modules': 'Ø§Ù„ÙˆØ­Ø¯Ø§Øª', 'nav.pricing': 'Ø§Ù„Ø¨Ø§Ù‚Ø§Øª', 'nav.faq': 'Ø§Ù„Ø£Ø³Ø¦Ù„Ø©', 'nav.contact': 'Ø§ØªØµÙ„ Ø¨Ù†Ø§',
  'nav.login': 'ØªØ³Ø¬ÙŠÙ„ Ø§Ù„Ø¯Ø®ÙˆÙ„', 'nav.trial': 'Ø§Ø¨Ø¯Ø£ Ù…Ø¬Ø§Ù†Ù‹Ø§', 'nav.super': 'Ø§Ù„Ù…Ø´Ø±Ù Ø§Ù„Ø¹Ø§Ù…',
  'hero.badge': 'Ù„ÙˆØ­Ø© ÙˆØ§Ø­Ø¯Ø© Ù„Ø¥Ø¯Ø§Ø±Ø© Ø§Ù„Ø³ÙƒÙ† ÙˆØ§Ù„Ù…Ø¯Ù† Ø§Ù„Ø¬Ø§Ù…Ø¹ÙŠØ©',
  'hero.title1': 'Ø§ØªØ±Ùƒ Ø§Ù„Ø¬Ø¯Ø§ÙˆÙ„ Ø¬Ø§Ù†Ø¨Ù‹Ø§ØŒ', 'hero.title2': 'ÙˆØ£Ø¯Ø± Ù…Ù†Ø´Ø£ØªÙƒ Ù…Ù† Ø´Ø§Ø´Ø© ÙˆØ§Ø­Ø¯Ø©.',
  'hero.subtitle': 'Ø¥Ø´ØºØ§Ù„ Ø§Ù„ØºØ±Ù ÙˆØ§Ù„Ø£Ø³Ø±Ù‘Ø©ØŒ Ø§Ù„Ø£Ù‚Ø³Ø§Ø·ØŒ Ø³Ø¬Ù„Ø§Øª Ø§Ù„Ø¯Ø®ÙˆÙ„ ÙˆØ§Ù„Ø®Ø±ÙˆØ¬ØŒ Ø·Ù„Ø¨Ø§Øª Ø§Ù„ØµÙŠØ§Ù†Ø© ÙˆØ§Ù„ØªÙ‚Ø§Ø±ÙŠØ±. Ù…Ø³Ø§Ø­Ø© Ø¹Ù…Ù„ Ù‡Ø§Ø¯Ø¦Ø© ÙˆÙˆØ§Ø¶Ø­Ø© Ø¨Ø¯Ù„ Ø§Ù„Ø¬Ø¯Ø§ÙˆÙ„ Ø§Ù„Ù…Ø¨Ø¹Ø«Ø±Ø©.',
  'hero.cta1': 'Ø§Ø¨Ø¯Ø£ 7 Ø£ÙŠØ§Ù… Ù…Ø¬Ø§Ù†Ù‹Ø§', 'hero.cta2': 'ÙƒÙŠÙ ÙŠØ¹Ù…Ù„ØŸ',
  'hero.stat1': 'Ø£Ø³Ø±Ù‘Ø© Ù…ÙØ¯Ø§Ø±Ø©', 'hero.stat1v': '+12,000', 'hero.stat2': 'Ù…Ø¯Ø© Ø§Ù„Ø¥Ø¹Ø¯Ø§Ø¯', 'hero.stat2v': '10 Ø¯Ù‚Ø§Ø¦Ù‚', 'hero.stat3': 'Ø£Ù…Ø§Ù† Ø§Ù„Ø¨ÙŠØ§Ù†Ø§Øª', 'hero.stat3v': 'Ù…ØªÙˆØ§ÙÙ‚ Ù…Ø¹ KVKK',
  'preview.title': 'Ø®Ø±ÙŠØ·Ø© Ø§Ù„Ø¥Ø´ØºØ§Ù„', 'preview.occupancy': 'Ù…Ø´ØºÙˆÙ„', 'preview.empty': 'Ù…ØªØ§Ø­', 'preview.reserved': 'Ù…Ø­Ø¬ÙˆØ²',
  'preview.payments': 'Ù…Ù„Ø®Øµ Ø§Ù„Ø£Ù‚Ø³Ø§Ø·', 'preview.collected': 'Ø§Ù„Ù…ÙØ­ØµÙ‘Ù„', 'preview.pending': 'Ø§Ù„Ù…Ø¹Ù„Ù‘Ù‚', 'preview.overdue': 'Ø§Ù„Ù…ØªØ£Ø®Ø±',
  'modules.title': 'ÙƒÙ„ Ø§Ù„ÙˆØ­Ø¯Ø§Øª Ø§Ù„ØªÙŠ ØªØ­ØªØ§Ø¬Ù‡Ø§ Ù…Ù†Ø´Ø£ØªÙƒ', 'modules.subtitle': 'Ø§Ø¬Ù…Ø¹ Ø¹Ù…Ù„Ùƒ Ø§Ù„ÙŠÙˆÙ…ÙŠ ÙÙŠ Ù…Ø³Ø§Ø± ÙˆØ§Ø­Ø¯ Ø¯ÙˆÙ† ØªØ¹Ù„Ù… Ù†Ø¸Ø§Ù… Ø¬Ø¯ÙŠØ¯.',
  'm1.title': 'Ø®Ø±ÙŠØ·Ø© Ø§Ù„ØºØ±Ù ÙˆØ§Ù„Ø·ÙˆØ§Ø¨Ù‚ ÙˆØ§Ù„Ø£Ø³Ø±Ù‘Ø©', 'm1.desc': 'Ø´Ø§Ù‡Ø¯ Ø§Ù„Ø¥Ø´ØºØ§Ù„ Ø­Ø³Ø¨ Ø§Ù„Ù…Ø¨Ù†Ù‰ ÙˆØ§Ù„Ø·Ø§Ø¨Ù‚ ÙˆØ¹ÙŠÙ‘Ù† Ø³Ø±ÙŠØ±Ù‹Ø§ Ù…ØªØ§Ø­Ù‹Ø§ Ø¨Ù†Ù‚Ø±Ø© ÙˆØ§Ø­Ø¯Ø©.',
  'm2.title': 'Ø§Ù„ØªØ³Ø¬ÙŠÙ„ ÙˆØ§Ù„Ø¹Ù‚Ø¯ Ø§Ù„Ø±Ù‚Ù…ÙŠ', 'm2.desc': 'Ø§Ø­ÙØ¸ Ø¨ÙŠØ§Ù†Ø§Øª Ø§Ù„Ù‡ÙˆÙŠØ© ÙˆÙˆÙ„ÙŠ Ø§Ù„Ø£Ù…Ø± ÙˆØ§Ù„Ø·ÙˆØ§Ø±Ø¦ ÙˆØ£Ù†Ø´Ø¦ Ø¹Ù‚Ø¯ Ø§Ù„Ø³ÙƒÙ† Ø¨ØµÙŠØºØ© PDF.',
  'm3.title': 'Ù…ØªØ§Ø¨Ø¹Ø© Ø§Ù„Ø£Ù‚Ø³Ø§Ø· ÙˆØ§Ù„ØªØ­ØµÙŠÙ„', 'm3.desc': 'Ù‚Ø³Ù‘Ù… Ø±Ø³ÙˆÙ… Ø§Ù„Ø³ÙƒÙ† Ø¥Ù„Ù‰ Ø£Ù‚Ø³Ø§Ø· ÙˆØªØ§Ø¨Ø¹ Ø§Ù„Ù…Ø¯ÙÙˆØ¹ ÙˆØ§Ù„Ù…ØªØ£Ø®Ø± ÙˆØ£ØµØ¯Ø± Ø§Ù„Ø¥ÙŠØµØ§Ù„Ø§Øª.',
  'm4.title': 'ØªØ°ÙƒÙŠØ± Ø¹Ø¨Ø± ÙˆØ§ØªØ³Ø§Ø¨ ÙˆØ§Ù„Ø±Ø³Ø§Ø¦Ù„', 'm4.desc': 'Ø£Ø±Ø³Ù„ Ø±Ø³Ø§Ù„Ø© Ø¬Ø§Ù‡Ø²Ø© Ù„Ù„Ø·Ø§Ù„Ø¨ Ø£Ùˆ ÙˆÙ„ÙŠ Ø§Ù„Ø£Ù…Ø± Ù„Ù„Ø£Ù‚Ø³Ø§Ø· Ø§Ù„Ù‚Ø§Ø¯Ù…Ø© Ø¨Ù†Ù‚Ø±Ø© ÙˆØ§Ø­Ø¯Ø©.',
  'm5.title': 'Ø§Ù„Ø£Ø¹Ø·Ø§Ù„ ÙˆØ§Ù„ØµÙŠØ§Ù†Ø© ÙˆØ§Ù„Ø£ØµÙˆÙ„', 'm5.desc': 'Ø£Ø¯Ø± Ø£Ø¹Ø·Ø§Ù„ Ø§Ù„ØºØ±Ù ÙˆØ·Ù„Ø¨Ø§Øª Ø§Ù„ØµÙŠØ§Ù†Ø© ÙˆØ§Ù„Ø£ØµÙˆÙ„ Ø§Ù„Ù…Ø³Ù„Ù‘Ù…Ø© ÙÙŠ Ù…ÙƒØ§Ù† ÙˆØ§Ø­Ø¯.',
  'm6.title': 'Ø§Ù„Ø¯Ø®ÙˆÙ„ ÙˆØ§Ù„Ø®Ø±ÙˆØ¬ ÙˆØ§Ù„Ø¥Ø¬Ø§Ø²Ø§Øª', 'm6.desc': 'Ø³Ø¬Ù‘Ù„ Ø¥Ø¬Ø§Ø²Ø§Øª Ù†Ù‡Ø§ÙŠØ© Ø§Ù„Ø£Ø³Ø¨ÙˆØ¹ ÙˆØ£ÙˆÙ‚Ø§Øª Ø§Ù„Ø¯Ø®ÙˆÙ„ ÙˆØ§Ù„Ø®Ø±ÙˆØ¬ ÙˆØ§Ù„ØªØ£Ø®ÙŠØ± Ù…Ù† Ø´Ø§Ø´Ø© Ø§Ù„Ø£Ù…Ù†.',
  'm7.title': 'Ø§Ù„ØµÙ†Ø¯ÙˆÙ‚ ÙˆØ§Ù„Ø¥ÙŠØ±Ø§Ø¯Ø§Øª ÙˆØ§Ù„ØªÙ‚Ø§Ø±ÙŠØ±', 'm7.desc': 'Ø´Ø§Ù‡Ø¯ Ø§Ù„ØªØ­ØµÙŠÙ„ Ø§Ù„Ø´Ù‡Ø±ÙŠ ÙˆØ§Ù„Ù…ØµØ±ÙˆÙØ§Øª ÙˆØµØ§ÙÙŠ Ø§Ù„Ø±Ø¨Ø­ ÙˆÙ†Ø³Ø¨Ø© Ø§Ù„Ø¥Ø´ØºØ§Ù„ ÙƒØ±Ø³ÙˆÙ… Ø¨ÙŠØ§Ù†ÙŠØ© ÙˆØµØ¯Ù‘Ø±Ù‡Ø§ Ø¥Ù„Ù‰ Excel.',
  'm8.title': 'Ø§Ù„Ù…ÙˆØ¸ÙÙˆÙ† ÙˆØ§Ù„ØµÙ„Ø§Ø­ÙŠØ§Øª', 'm8.desc': 'Ø­Ø¯Ù‘Ø¯ ÙˆØµÙˆÙ„Ù‹Ø§ Ø­Ø³Ø¨ Ø§Ù„Ø¯ÙˆØ± Ù„Ù„Ù…Ø¯ÙŠØ± ÙˆØ§Ù„Ù…Ø­Ø§Ø³Ø¨Ø© ÙˆØ§Ù„Ø§Ø³ØªÙ‚Ø¨Ø§Ù„ ÙˆØ§Ù„ÙÙ†ÙŠÙŠÙ†.',
  'board.badge': 'لوحة مباشرة للسكان', 'board.title': 'الإعلانات وقائمة الطعام الأسبوعية في شاشة واحدة دون تسجيل دخول', 'board.subtitle': 'لوحة المنشأة هي أسهل طريقة لمشاركة الإعلانات الحالية وقائمة الطعام الأسبوعية مع السكان. أرسل الرابط أو ضعه على شاشة عرض وحدّثه في أي وقت.', 'board.f1': 'الإعلانات المنشورة', 'board.f1d': 'تظهر إعلاناتك على اللوحة فورًا؛ حرّرها أو أخفِها بنقرة.', 'board.f2': 'قائمة الطعام الأسبوعية', 'board.f2d': 'حرّر القائمة من اللوحة؛ تتحدّث اللوحة فورًا ليرى السكان أحدث نسخة.', 'board.f3': 'قابلة للمشاركة دون تسجيل', 'board.f3d': 'رابط خاص برمز المنشأة يتيح للسكان رؤية اللوحة والقائمة دون تسجيل دخول.', 'board.cta': 'شاهد لوحة نموذجية', 'board.previewTitle': 'لوحة المنشأة', 'board.previewAnn': 'الإعلانات', 'board.previewMenu': 'قائمة الطعام الأسبوعية', 'board.sampleAnn': 'بخصوص انقطاع الماء', 'board.sampleAnnBody': 'سينقطع الماء عن المبنى A غدًا من 10:00 إلى 12:00.',
  'pricing.title': 'Ø¨Ø§Ù‚Ø© ØªÙ†Ø§Ø³Ø¨ Ø­Ø¬Ù… Ù…Ù†Ø´Ø£ØªÙƒ', 'pricing.subtitle': 'Ø¬Ø±Ù‘Ø¨ 7 Ø£ÙŠØ§Ù… Ù…Ø¬Ø§Ù†Ù‹Ø§. ÙˆØ¥Ù† Ù†Ø§Ø³Ø¨ØªÙƒØŒ Ù†Ø®ØªØ§Ø± Ù…Ø¹Ù‹Ø§ Ø§Ù„Ø¨Ø§Ù‚Ø© Ø§Ù„Ù…Ù†Ø§Ø³Ø¨Ø©.',
  'pricing.popular': 'Ø§Ù„Ø£ÙƒØ«Ø± Ø§Ø®ØªÙŠØ§Ø±Ù‹Ø§', 'pricing.trial': 'ØªØ¬Ø±Ø¨Ø©', 'pricing.monthly': 'Ø´Ù‡Ø±ÙŠ', 'pricing.quarterly': '3 Ø£Ø´Ù‡Ø±', 'pricing.semiannual': '6 Ø£Ø´Ù‡Ø±', 'pricing.yearly': 'Ø³Ù†ÙˆÙŠ',
  'pricing.days': 'ÙŠÙˆÙ…', 'pricing.beds': 'Ø³Ø±ÙŠØ±', 'pricing.branches': 'ÙØ±Ø¹', 'pricing.unlimited': 'ØºÙŠØ± Ù…Ø­Ø¯ÙˆØ¯',
  'pricing.trialBtn': 'Ø§Ø¨Ø¯Ø£ Ù…Ø¬Ø§Ù†Ù‹Ø§', 'pricing.contactBtn': 'Ø§Ø³Ø£Ù„ Ø¹Ø¨Ø± ÙˆØ§ØªØ³Ø§Ø¨', 'pricing.note': 'ØªÙˆØ§ØµÙ„ Ù…Ø¹Ù†Ø§ Ø¹Ø¨Ø± ÙˆØ§ØªØ³Ø§Ø¨ Ù„Ù…Ø¹Ø±ÙØ© Ø§Ù„Ø£Ø³Ø¹Ø§Ø± ÙˆØ®Ø·Ø· Ø§Ù„Ø¯ÙØ¹.',
  'about.title': 'Ù…Ù† Ù†Ø­Ù†', 'contact.title': 'Ø§ØªØµÙ„ Ø¨Ù†Ø§', 'contact.hours': 'Ø³Ø§Ø¹Ø§Øª Ø§Ù„Ø¹Ù…Ù„', 'contact.address': 'Ø§Ù„Ø¹Ù†ÙˆØ§Ù†', 'contact.email': 'Ø§Ù„Ø¨Ø±ÙŠØ¯ Ø§Ù„Ø¥Ù„ÙƒØªØ±ÙˆÙ†ÙŠ', 'contact.phone': 'Ø§Ù„Ù‡Ø§ØªÙ', 'contact.whatsapp': 'ÙˆØ§ØªØ³Ø§Ø¨',
  'faq.title': 'Ø§Ù„Ø£Ø³Ø¦Ù„Ø© Ø§Ù„Ø´Ø§Ø¦Ø¹Ø©',
  'faq.q1': 'ÙƒÙ… ÙŠØ³ØªØºØ±Ù‚ Ø§Ù„Ø¥Ø¹Ø¯Ø§Ø¯ØŸ', 'faq.a1': 'Ø§Ù„Ù„ÙˆØ­Ø© Ø¬Ø§Ù‡Ø²Ø© Ø¨Ø¹Ø¯ Ø§Ù„ØªØ³Ø¬ÙŠÙ„. Ø£Ø¶Ù ØºØ±ÙÙƒ ÙˆÙ…Ø¨Ø§Ù†ÙŠÙƒ ÙˆØ§Ø¨Ø¯Ø£ ÙÙŠ Ø§Ù„ÙŠÙˆÙ… Ù†ÙØ³Ù‡.',
  'faq.q2': 'Ù‡Ù„ ØªØ·Ù„Ø¨ Ø¨ÙŠØ§Ù†Ø§Øª Ø§Ù„Ø¨Ø·Ø§Ù‚Ø© Ù„Ù„ØªØ¬Ø±Ø¨Ø©ØŸ', 'faq.a2': 'Ù„Ø§. ØªØ¬Ø±Ø¨Ø© 7 Ø£ÙŠØ§Ù… Ù„Ø§ ØªØ­ØªØ§Ø¬ Ø¨Ø·Ø§Ù‚Ø©. ÙˆØ¥Ù† Ø±ØºØ¨Øª Ø¨Ø§Ù„Ù…ØªØ§Ø¨Ø¹Ø© ØªÙˆØ§ØµÙ„ Ù…Ø¹Ù†Ø§ ÙÙ‚Ø·.',
  'faq.q3': 'Ø£ÙŠÙ† ØªÙØ­ÙØ¸ Ø¨ÙŠØ§Ù†Ø§ØªÙŠØŸ', 'faq.a3': 'ØªÙØ­ÙØ¸ Ø§Ù„Ø¨ÙŠØ§Ù†Ø§Øª Ø¹Ù„Ù‰ Ø®Ø§Ø¯Ù…Ù†Ø§ Ø§Ù„Ø®Ø§Øµ ÙÙŠ Ù…Ø³Ø§Ø­Ø© Ù…Ø¹Ø²ÙˆÙ„Ø© Ù„Ù…Ù†Ø´Ø£ØªÙƒ. ÙƒÙ„ Ù…Ù†Ø´Ø£Ø© ØªØ±Ù‰ Ø³Ø¬Ù„Ø§ØªÙ‡Ø§ ÙÙ‚Ø·.',
  'faq.q4': 'Ù‡Ù„ ÙŠÙ…ÙƒÙ† Ù†Ù‚Ù„ Ø³Ø¬Ù„Ø§ØªÙ†Ø§ Ø§Ù„Ø­Ø§Ù„ÙŠØ©ØŸ', 'faq.a4': 'Ø£Ø±Ø³Ù„ Ù„Ù†Ø§ Ù‚ÙˆØ§Ø¦Ù… Excel ÙˆØ³Ù†Ø³ØªÙˆØ±Ø¯ Ø³Ø¬Ù„Ø§Øª Ø§Ù„Ø·Ù„Ø§Ø¨ ÙˆØ§Ù„ØºØ±Ù Ù…Ø¹Ù‹Ø§ Ø£Ø«Ù†Ø§Ø¡ Ø§Ù„Ø¥Ø¹Ø¯Ø§Ø¯.',
  'faq.q5': 'Ù‡Ù„ ÙŠÙ…ÙƒÙ† Ø·Ø¨Ø§Ø¹Ø© Ø§Ù„ÙÙˆØ§ØªÙŠØ± ÙˆØ§Ù„Ø¹Ù‚ÙˆØ¯ØŸ', 'faq.a5': 'Ù†Ø¹Ù…. ÙŠÙ…ÙƒÙ† ØªÙ†Ø²ÙŠÙ„ Ø¹Ù‚ÙˆØ¯ Ø§Ù„Ø³ÙƒÙ† ÙˆØ¥ÙŠØµØ§Ù„Ø§Øª Ø§Ù„ØªØ­ØµÙŠÙ„ Ø¨ØµÙŠØºØ© PDF Ù…Ù† Ø§Ù„Ù„ÙˆØ­Ø©.',
  'cta.title': 'Ø§Ø¨Ø¯Ø£ Ø§Ù„ÙŠÙˆÙ… ÙˆØ§Ø¹Ù…Ù„ Ø¨Ù‡Ø¯ÙˆØ¡ ØºØ¯Ù‹Ø§.', 'cta.subtitle': '7 Ø£ÙŠØ§Ù… Ù…Ø¬Ø§Ù†Ù‹Ø§. Ø¨Ù„Ø§ Ø¨Ø·Ø§Ù‚Ø© ÙˆØ¨Ù„Ø§ Ø§Ù„ØªØ²Ø§Ù….', 'cta.button': 'Ø£Ù†Ø´Ø¦ Ø­Ø³Ø§Ø¨Ù‹Ø§ Ù…Ø¬Ø§Ù†ÙŠÙ‹Ø§',
  'footer.tagline': 'Ù„ÙˆØ­Ø© Ø¥Ø¯Ø§Ø±Ø© Ù‡Ø§Ø¯Ø¦Ø© ÙˆÙˆØ§Ø¶Ø­Ø© Ù„Ù„Ø³ÙƒÙ† ÙˆØ§Ù„Ù…Ø¯Ù† Ø§Ù„Ø¬Ø§Ù…Ø¹ÙŠØ©.', 'footer.product': 'Ø§Ù„Ù…Ù†ØªØ¬', 'footer.legal': 'Ù‚Ø§Ù†ÙˆÙ†ÙŠ', 'footer.contact': 'Ø§ØªØµÙ„ Ø¨Ù†Ø§',
  'footer.rights': 'Ø¬Ù…ÙŠØ¹ Ø§Ù„Ø­Ù‚ÙˆÙ‚ Ù…Ø­ÙÙˆØ¸Ø©.', 'footer.cookies': 'Ø¥Ø¹Ø¯Ø§Ø¯Ø§Øª Ù…Ù„ÙØ§Øª ØªØ¹Ø±ÙŠÙ Ø§Ù„Ø§Ø±ØªØ¨Ø§Ø·', 'footer.kvkk': 'Ø¥Ø´Ø¹Ø§Ø± Ø­Ù…Ø§ÙŠØ© Ø§Ù„Ø¨ÙŠØ§Ù†Ø§Øª', 'footer.privacy': 'Ø³ÙŠØ§Ø³Ø© Ø§Ù„Ø®ØµÙˆØµÙŠØ©', 'footer.terms': 'Ø´Ø±ÙˆØ· Ø§Ù„Ø§Ø³ØªØ®Ø¯Ø§Ù…', 'footer.cookiePolicy': 'Ø³ÙŠØ§Ø³Ø© Ù…Ù„ÙØ§Øª ØªØ¹Ø±ÙŠÙ Ø§Ù„Ø§Ø±ØªØ¨Ø§Ø·',
  'auth.loginTitle': 'Ø£Ù‡Ù„Ù‹Ø§ Ø¨Ø¹ÙˆØ¯ØªÙƒ', 'auth.loginSubtitle': 'Ø³Ø¬Ù‘Ù„ Ø§Ù„Ø¯Ø®ÙˆÙ„ Ø¥Ù„Ù‰ Ù„ÙˆØ­Ø© Ù…Ù†Ø´Ø£ØªÙƒ.', 'auth.identifier': 'Ø§Ø³Ù… Ø§Ù„Ù…Ø³ØªØ®Ø¯Ù… Ø£Ùˆ Ø§Ù„Ø¨Ø±ÙŠØ¯', 'auth.password': 'ÙƒÙ„Ù…Ø© Ø§Ù„Ù…Ø±ÙˆØ±',
  'auth.loginBtn': 'ØªØ³Ø¬ÙŠÙ„ Ø§Ù„Ø¯Ø®ÙˆÙ„', 'auth.noAccount': 'Ù„ÙŠØ³ Ù„Ø¯ÙŠÙƒ Ø­Ø³Ø§Ø¨ØŸ', 'auth.register': 'Ø¬Ø±Ù‘Ø¨ Ù…Ø¬Ø§Ù†Ù‹Ø§', 'auth.show': 'Ø¥Ø¸Ù‡Ø§Ø±', 'auth.hide': 'Ø¥Ø®ÙØ§Ø¡',
  'auth.story': 'Ø­ÙˆÙ‘Ù„ Ù…Ù†Ø´Ø£ØªÙƒ Ø¥Ù„Ù‰ Ø±Ù‚Ù…ÙŠØ©', 'auth.storyDesc': 'Ø´Ø§Ù‡Ø¯ Ø§Ù„Ø¥Ø´ØºØ§Ù„ ÙˆØ§Ù„ØªØ­ØµÙŠÙ„ ÙˆØ³Ø¬Ù„Ø§Øª Ø§Ù„Ø¯Ø®ÙˆÙ„ ÙˆØ§Ù„Ø®Ø±ÙˆØ¬ ÙÙŠ Ø´Ø§Ø´Ø© ÙˆØ§Ø­Ø¯Ø©. ØªØ¨Ù‚Ù‰ Ø¨ÙŠØ§Ù†Ø§ØªÙƒ Ù…Ø¹Ø²ÙˆÙ„Ø© Ù„Ù…Ù†Ø´Ø£ØªÙƒ.', 'auth.security': 'ØªÙØ­ÙØ¸ Ø¨ÙŠØ§Ù†Ø§ØªÙƒ ÙÙŠ Ù…Ø³Ø§Ø­Ø© Ù…Ø¹Ø²ÙˆÙ„Ø© Ù…Ø®ØµØµØ© Ù„Ù…Ù†Ø´Ø£ØªÙƒ.',
  'register.title': 'Ø¬Ø±Ù‘Ø¨ 7 Ø£ÙŠØ§Ù… Ù…Ø¬Ø§Ù†Ù‹Ø§', 'register.subtitle': 'Ø¨Ù„Ø§ Ø¨Ø·Ø§Ù‚Ø©. Ø£Ù†Ø´Ø¦ Ø­Ø³Ø§Ø¨Ùƒ ÙˆØ§Ù„Ù„ÙˆØ­Ø© Ø¬Ø§Ù‡Ø²Ø© ÙÙŠ Ø§Ù„ÙŠÙˆÙ… Ù†ÙØ³Ù‡.', 'register.business': 'Ø§Ø³Ù… Ø§Ù„Ù…Ù†Ø´Ø£Ø©', 'register.username': 'Ø§Ø³Ù… Ø§Ù„Ù…Ø³ØªØ®Ø¯Ù…', 'register.email': 'Ø§Ù„Ø¨Ø±ÙŠØ¯ Ø§Ù„Ø¥Ù„ÙƒØªØ±ÙˆÙ†ÙŠ', 'register.phone': 'Ø§Ù„Ù‡Ø§ØªÙ', 'register.city': 'Ø§Ù„Ù…Ø¯ÙŠÙ†Ø©', 'register.password': 'ÙƒÙ„Ù…Ø© Ø§Ù„Ù…Ø±ÙˆØ±', 'register.kvkk': 'Ù‚Ø±Ø£Øª Ø¥Ø´Ø¹Ø§Ø± Ø­Ù…Ø§ÙŠØ© Ø§Ù„Ø¨ÙŠØ§Ù†Ø§Øª ÙˆØ£ÙˆØ§ÙÙ‚ Ø¹Ù„ÙŠÙ‡.', 'register.submit': 'Ø¥Ù†Ø´Ø§Ø¡ Ø§Ù„Ø­Ø³Ø§Ø¨', 'register.haveAccount': 'Ù„Ø¯ÙŠÙƒ Ø­Ø³Ø§Ø¨ Ø¨Ø§Ù„ÙØ¹Ù„ØŸ', 'register.login': 'ØªØ³Ø¬ÙŠÙ„ Ø§Ù„Ø¯Ø®ÙˆÙ„',
  'cookie.text': 'Ù†Ø³ØªØ®Ø¯Ù… Ù…Ù„ÙØ§Øª ØªØ¹Ø±ÙŠÙ Ø§Ø±ØªØ¨Ø§Ø· Ø£Ø³Ø§Ø³ÙŠØ© Ù„Ù„Ø¬Ù„Ø³Ø© ÙˆØ§Ù„Ø£Ù…Ø§Ù†. ÙˆØ¨Ù…ÙˆØ§ÙÙ‚ØªÙƒ Ù‚Ø¯ Ù†Ø³ØªØ®Ø¯Ù… Ù…Ù„ÙØ§Øª ØªØ­Ù„ÙŠÙ„ÙŠØ© Ù„ØªØ­Ø³ÙŠÙ† Ø§Ù„ØªØ¬Ø±Ø¨Ø©.', 'cookie.accept': 'Ù‚Ø¨ÙˆÙ„ Ø§Ù„ÙƒÙ„', 'cookie.essential': 'Ø§Ù„Ø£Ø³Ø§Ø³ÙŠØ© ÙÙ‚Ø·', 'cookie.settings': 'Ø¥Ø¹Ø¯Ø§Ø¯Ø§Øª Ø§Ù„Ø§Ø±ØªØ¨Ø§Ø·',
  'legal.back': 'Ø§Ù„Ø¹ÙˆØ¯Ø© Ù„Ù„Ø±Ø¦ÙŠØ³ÙŠØ©', 'legal.binding': 'Ø§Ù„Ù†Ø³Ø®Ø© Ø§Ù„Ù…Ù„Ø²Ù…Ø© Ù…Ù† Ø§Ù„Ù†ØµÙˆØµ Ø§Ù„Ù‚Ø§Ù†ÙˆÙ†ÙŠØ© Ù‡ÙŠ Ø§Ù„ØªØ±ÙƒÙŠØ©.', 'legal.kvkk': 'Ø¥Ø´Ø¹Ø§Ø± Ø­Ù…Ø§ÙŠØ© Ø§Ù„Ø¨ÙŠØ§Ù†Ø§Øª', 'legal.cookie': 'Ø³ÙŠØ§Ø³Ø© Ø§Ù„Ø§Ø±ØªØ¨Ø§Ø·', 'legal.privacy': 'Ø³ÙŠØ§Ø³Ø© Ø§Ù„Ø®ØµÙˆØµÙŠØ©', 'legal.terms': 'Ø´Ø±ÙˆØ· Ø§Ù„Ø§Ø³ØªØ®Ø¯Ø§Ù…',
  'common.loading': 'Ø¬Ø§Ø±Ù Ø§Ù„ØªØ­Ù…ÙŠÙ„â€¦', 'common.error': 'Ø­Ø¯Ø« Ø®Ø·Ø£ Ù…Ø§.', 'common.backHome': 'Ø§Ù„Ø±Ø¦ÙŠØ³ÙŠØ©',
};

const ru: Dict = {
  'nav.features': 'Ğ’Ğ¾Ğ·Ğ¼Ğ¾Ğ¶Ğ½Ğ¾ÑÑ‚Ğ¸', 'nav.modules': 'ĞœĞ¾Ğ´ÑƒĞ»Ğ¸', 'nav.pricing': 'Ğ¢Ğ°Ñ€Ğ¸Ñ„Ñ‹', 'nav.faq': 'Ğ’Ğ¾Ğ¿Ñ€Ğ¾ÑÑ‹', 'nav.contact': 'ĞšĞ¾Ğ½Ñ‚Ğ°ĞºÑ‚Ñ‹',
  'nav.login': 'Ğ’Ğ¾Ğ¹Ñ‚Ğ¸', 'nav.trial': 'ĞŸĞ¾Ğ¿Ñ€Ğ¾Ğ±Ğ¾Ğ²Ğ°Ñ‚ÑŒ Ğ±ĞµÑĞ¿Ğ»Ğ°Ñ‚Ğ½Ğ¾', 'nav.super': 'Ğ¡ÑƒĞ¿ĞµÑ€-Ğ°Ğ´Ğ¼Ğ¸Ğ½',
  'hero.badge': 'ĞĞ´Ğ½Ğ° Ğ¿Ğ°Ğ½ĞµĞ»ÑŒ Ğ´Ğ»Ñ Ğ¾Ğ±Ñ‰ĞµĞ¶Ğ¸Ñ‚Ğ¸Ğ¹ Ğ¸ Ğ°Ğ¿Ğ°Ñ€Ñ‚Ğ°Ğ¼ĞµĞ½Ñ‚Ğ¾Ğ²',
  'hero.title1': 'Ğ£Ğ±ĞµÑ€Ğ¸Ñ‚Ğµ Ñ‚Ğ°Ğ±Ğ»Ğ¸Ñ†Ñ‹.', 'hero.title2': 'Ğ£Ğ¿Ñ€Ğ°Ğ²Ğ»ÑĞ¹Ñ‚Ğµ Ğ¾Ğ±ÑŠĞµĞºÑ‚Ğ¾Ğ¼ Ñ Ğ¾Ğ´Ğ½Ğ¾Ğ³Ğ¾ ÑĞºÑ€Ğ°Ğ½Ğ°.',
  'hero.subtitle': 'Ğ—Ğ°Ğ¿Ğ¾Ğ»Ğ½ÑĞµĞ¼Ğ¾ÑÑ‚ÑŒ Ğ¼ĞµÑÑ‚, Ñ€Ğ°ÑÑÑ€Ğ¾Ñ‡ĞºĞ¸, Ğ¶ÑƒÑ€Ğ½Ğ°Ğ» Ğ²Ñ…Ğ¾Ğ´Ğ¾Ğ² Ğ¸ Ğ²Ñ‹Ñ…Ğ¾Ğ´Ğ¾Ğ², Ğ·Ğ°ÑĞ²ĞºĞ¸ Ğ½Ğ° Ñ€ĞµĞ¼Ğ¾Ğ½Ñ‚ Ğ¸ Ğ¾Ñ‚Ñ‡Ñ‘Ñ‚Ñ‹. Ğ¡Ğ¿Ğ¾ĞºĞ¾Ğ¹Ğ½Ğ¾Ğµ Ğ¸ Ğ¿Ğ¾Ğ½ÑÑ‚Ğ½Ğ¾Ğµ Ñ€Ğ°Ğ±Ğ¾Ñ‡ĞµĞµ Ğ¿Ñ€Ğ¾ÑÑ‚Ñ€Ğ°Ğ½ÑÑ‚Ğ²Ğ¾ Ğ²Ğ¼ĞµÑÑ‚Ğ¾ Ñ€Ğ°Ğ·Ñ€Ğ¾Ğ·Ğ½ĞµĞ½Ğ½Ñ‹Ñ… Ñ‚Ğ°Ğ±Ğ»Ğ¸Ñ†.',
  'hero.cta1': 'ĞĞ°Ñ‡Ğ°Ñ‚ÑŒ 7 Ğ´Ğ½ĞµĞ¹ Ğ±ĞµÑĞ¿Ğ»Ğ°Ñ‚Ğ½Ğ¾', 'hero.cta2': 'ĞšĞ°Ğº ÑÑ‚Ğ¾ Ñ€Ğ°Ğ±Ğ¾Ñ‚Ğ°ĞµÑ‚',
  'hero.stat1': 'Ğ£Ğ¿Ñ€Ğ°Ğ²Ğ»ÑĞµĞ¼Ñ‹Ñ… Ğ¼ĞµÑÑ‚', 'hero.stat1v': '12 000+', 'hero.stat2': 'ĞĞ°ÑÑ‚Ñ€Ğ¾Ğ¹ĞºĞ°', 'hero.stat2v': '10 Ğ¼Ğ¸Ğ½', 'hero.stat3': 'Ğ‘ĞµĞ·Ğ¾Ğ¿Ğ°ÑĞ½Ğ¾ÑÑ‚ÑŒ Ğ´Ğ°Ğ½Ğ½Ñ‹Ñ…', 'hero.stat3v': 'Ğ¡Ğ¾Ğ¾Ñ‚Ğ²ĞµÑ‚ÑÑ‚Ğ²Ğ¸Ğµ KVKK',
  'preview.title': 'ĞšĞ°Ñ€Ñ‚Ğ° Ğ·Ğ°Ğ½ÑÑ‚Ğ¾ÑÑ‚Ğ¸', 'preview.occupancy': 'Ğ—Ğ°Ğ½ÑÑ‚Ğ¾', 'preview.empty': 'Ğ¡Ğ²Ğ¾Ğ±Ğ¾Ğ´Ğ½Ğ¾', 'preview.reserved': 'Ğ—Ğ°Ğ±Ñ€Ğ¾Ğ½Ğ¸Ñ€Ğ¾Ğ²Ğ°Ğ½Ğ¾',
  'preview.payments': 'Ğ¡Ğ²Ğ¾Ğ´ĞºĞ° Ñ€Ğ°ÑÑÑ€Ğ¾Ñ‡ĞµĞº', 'preview.collected': 'Ğ¡Ğ¾Ğ±Ñ€Ğ°Ğ½Ğ¾', 'preview.pending': 'ĞĞ¶Ğ¸Ğ´Ğ°ĞµÑ‚', 'preview.overdue': 'ĞŸÑ€Ğ¾ÑÑ€Ğ¾Ñ‡ĞµĞ½Ğ¾',
  'modules.title': 'Ğ’ÑĞµ Ğ¼Ğ¾Ğ´ÑƒĞ»Ğ¸, ĞºĞ¾Ñ‚Ğ¾Ñ€Ñ‹Ğµ Ğ½ÑƒĞ¶Ğ½Ñ‹ Ğ²Ğ°ÑˆĞµĞ¼Ñƒ Ğ¾Ğ±ÑŠĞµĞºÑ‚Ñƒ', 'modules.subtitle': 'Ğ¡Ğ¾Ğ±ĞµÑ€Ğ¸Ñ‚Ğµ ĞµĞ¶ĞµĞ´Ğ½ĞµĞ²Ğ½ÑƒÑ Ñ€Ğ°Ğ±Ğ¾Ñ‚Ñƒ Ğ² Ğ¾Ğ´Ğ¸Ğ½ Ğ¿Ğ¾Ñ‚Ğ¾Ğº, Ğ½Ğµ Ğ¸Ğ·ÑƒÑ‡Ğ°Ñ Ğ½Ğ¾Ğ²ÑƒÑ ÑĞ¸ÑÑ‚ĞµĞ¼Ñƒ.',
  'm1.title': 'ĞšĞ°Ñ€Ñ‚Ğ° ĞºĞ¾Ğ¼Ğ½Ğ°Ñ‚, ÑÑ‚Ğ°Ğ¶ĞµĞ¹ Ğ¸ Ğ¼ĞµÑÑ‚', 'm1.desc': 'Ğ¡Ğ¼Ğ¾Ñ‚Ñ€Ğ¸Ñ‚Ğµ Ğ·Ğ°Ğ½ÑÑ‚Ğ¾ÑÑ‚ÑŒ Ğ¿Ğ¾ ĞºĞ¾Ñ€Ğ¿ÑƒÑĞ°Ğ¼ Ğ¸ ÑÑ‚Ğ°Ğ¶Ğ°Ğ¼ Ğ¸ Ğ½Ğ°Ğ·Ğ½Ğ°Ñ‡Ğ°Ğ¹Ñ‚Ğµ ÑĞ²Ğ¾Ğ±Ğ¾Ğ´Ğ½Ğ¾Ğµ Ğ¼ĞµÑÑ‚Ğ¾ Ğ¾Ğ´Ğ½Ğ¸Ğ¼ ĞºĞ»Ğ¸ĞºĞ¾Ğ¼.',
  'm2.title': 'Ğ ĞµĞ³Ğ¸ÑÑ‚Ñ€Ğ°Ñ†Ğ¸Ñ Ğ¸ Ñ†Ğ¸Ñ„Ñ€Ğ¾Ğ²Ğ¾Ğ¹ Ğ´Ğ¾Ğ³Ğ¾Ğ²Ğ¾Ñ€', 'm2.desc': 'Ğ¥Ñ€Ğ°Ğ½Ğ¸Ñ‚Ğµ Ğ´Ğ°Ğ½Ğ½Ñ‹Ğµ ÑƒĞ´Ğ¾ÑÑ‚Ğ¾Ğ²ĞµÑ€ĞµĞ½Ğ¸Ñ, Ğ¾Ğ¿ĞµĞºÑƒĞ½Ğ° Ğ¸ ÑĞºÑÑ‚Ñ€ĞµĞ½Ğ½Ñ‹Ñ… ĞºĞ¾Ğ½Ñ‚Ğ°ĞºÑ‚Ğ¾Ğ²; ÑĞ¾Ğ·Ğ´Ğ°Ğ²Ğ°Ğ¹Ñ‚Ğµ Ğ´Ğ¾Ğ³Ğ¾Ğ²Ğ¾Ñ€ Ğ¿Ñ€Ğ¾Ğ¶Ğ¸Ğ²Ğ°Ğ½Ğ¸Ñ Ğ² PDF.',
  'm3.title': 'Ğ Ğ°ÑÑÑ€Ğ¾Ñ‡ĞºĞ¸ Ğ¸ ÑĞ±Ğ¾Ñ€ Ğ¿Ğ»Ğ°Ñ‚ĞµĞ¶ĞµĞ¹', 'm3.desc': 'Ğ Ğ°Ğ·Ğ´ĞµĞ»Ğ¸Ñ‚Ğµ Ğ¾Ğ¿Ğ»Ğ°Ñ‚Ñƒ Ğ¿Ñ€Ğ¾Ğ¶Ğ¸Ğ²Ğ°Ğ½Ğ¸Ñ Ğ½Ğ° Ñ‡Ğ°ÑÑ‚Ğ¸, Ğ¾Ñ‚ÑĞ»ĞµĞ¶Ğ¸Ğ²Ğ°Ğ¹Ñ‚Ğµ Ğ¾Ğ¿Ğ»Ğ°Ñ‡ĞµĞ½Ğ½Ğ¾Ğµ Ğ¸ Ğ¿Ñ€Ğ¾ÑÑ€Ğ¾Ñ‡ĞµĞ½Ğ½Ğ¾Ğµ, Ğ²Ñ‹Ğ´Ğ°Ğ²Ğ°Ğ¹Ñ‚Ğµ ĞºĞ²Ğ¸Ñ‚Ğ°Ğ½Ñ†Ğ¸Ğ¸.',
  'm4.title': 'ĞĞ°Ğ¿Ğ¾Ğ¼Ğ¸Ğ½Ğ°Ğ½Ğ¸Ñ Ğ² WhatsApp Ğ¸ SMS', 'm4.desc': 'ĞÑ‚Ğ¿Ñ€Ğ°Ğ²Ğ»ÑĞ¹Ñ‚Ğµ Ğ³Ğ¾Ñ‚Ğ¾Ğ²Ğ¾Ğµ ÑĞ¾Ğ¾Ğ±Ñ‰ĞµĞ½Ğ¸Ğµ ÑÑ‚ÑƒĞ´ĞµĞ½Ñ‚Ñƒ Ğ¸Ğ»Ğ¸ Ğ¾Ğ¿ĞµĞºÑƒĞ½Ñƒ Ğ¾ Ğ±Ğ»Ğ¸Ğ¶Ğ°Ğ¹ÑˆĞµĞ¼ Ğ¿Ğ»Ğ°Ñ‚ĞµĞ¶Ğµ Ğ¾Ğ´Ğ½Ğ¸Ğ¼ ĞºĞ»Ğ¸ĞºĞ¾Ğ¼.',
  'm5.title': 'ĞĞµĞ¸ÑĞ¿Ñ€Ğ°Ğ²Ğ½Ğ¾ÑÑ‚Ğ¸, Ñ€ĞµĞ¼Ğ¾Ğ½Ñ‚ Ğ¸ Ğ¸Ğ¼ÑƒÑ‰ĞµÑÑ‚Ğ²Ğ¾', 'm5.desc': 'Ğ£Ğ¿Ñ€Ğ°Ğ²Ğ»ÑĞ¹Ñ‚Ğµ Ğ½ĞµĞ¸ÑĞ¿Ñ€Ğ°Ğ²Ğ½Ğ¾ÑÑ‚ÑĞ¼Ğ¸ ĞºĞ¾Ğ¼Ğ½Ğ°Ñ‚, Ğ·Ğ°ÑĞ²ĞºĞ°Ğ¼Ğ¸ Ğ½Ğ° Ñ€ĞµĞ¼Ğ¾Ğ½Ñ‚ Ğ¸ Ğ·Ğ°ĞºÑ€ĞµĞ¿Ğ»Ñ‘Ğ½Ğ½Ñ‹Ğ¼ Ğ¸Ğ¼ÑƒÑ‰ĞµÑÑ‚Ğ²Ğ¾Ğ¼ Ğ² Ğ¾Ğ´Ğ½Ğ¾Ğ¼ Ğ¼ĞµÑÑ‚Ğµ.',
  'm6.title': 'Ğ’Ñ…Ğ¾Ğ´, Ğ²Ñ‹Ñ…Ğ¾Ğ´ Ğ¸ Ğ¾Ñ‚Ğ¿ÑƒÑĞºĞ°', 'm6.desc': 'Ğ¤Ğ¸ĞºÑĞ¸Ñ€ÑƒĞ¹Ñ‚Ğµ Ğ¾Ñ‚Ğ¿ÑƒÑĞºĞ° Ğ½Ğ° Ğ²Ñ‹Ñ…Ğ¾Ğ´Ğ½Ñ‹Ğµ, Ğ²Ñ€ĞµĞ¼Ñ Ğ²Ñ…Ğ¾Ğ´Ğ° Ğ¸ Ğ²Ñ‹Ñ…Ğ¾Ğ´Ğ° Ğ¸ Ğ¾Ğ¿Ğ¾Ğ·Ğ´Ğ°Ğ½Ğ¸Ñ Ğ½Ğ° ÑĞºÑ€Ğ°Ğ½Ğµ Ğ¾Ñ…Ñ€Ğ°Ğ½Ñ‹.',
  'm7.title': 'ĞšĞ°ÑÑĞ°, Ğ´Ğ¾Ñ…Ğ¾Ğ´Ñ‹ Ğ¸ Ğ¾Ñ‚Ñ‡Ñ‘Ñ‚Ñ‹', 'm7.desc': 'Ğ¡Ğ¼Ğ¾Ñ‚Ñ€Ğ¸Ñ‚Ğµ ÑĞ±Ğ¾Ñ€Ñ‹, Ñ€Ğ°ÑÑ…Ğ¾Ğ´Ñ‹, Ñ‡Ğ¸ÑÑ‚ÑƒÑ Ğ¿Ñ€Ğ¸Ğ±Ñ‹Ğ»ÑŒ Ğ¸ Ğ·Ğ°Ğ½ÑÑ‚Ğ¾ÑÑ‚ÑŒ Ğ² Ğ²Ğ¸Ğ´Ğµ Ğ³Ñ€Ğ°Ñ„Ğ¸ĞºĞ¾Ğ² Ğ¸ ÑĞºÑĞ¿Ğ¾Ñ€Ñ‚Ğ¸Ñ€ÑƒĞ¹Ñ‚Ğµ Ğ² Excel.',
  'm8.title': 'Ğ¡Ğ¾Ñ‚Ñ€ÑƒĞ´Ğ½Ğ¸ĞºĞ¸ Ğ¸ Ğ¿Ñ€Ğ°Ğ²Ğ°', 'm8.desc': 'ĞĞ°ÑÑ‚Ñ€Ğ¾Ğ¹Ñ‚Ğµ Ğ´Ğ¾ÑÑ‚ÑƒĞ¿ Ğ¿Ğ¾ Ñ€Ğ¾Ğ»ÑĞ¼ Ğ´Ğ»Ñ Ñ€ÑƒĞºĞ¾Ğ²Ğ¾Ğ´Ğ¸Ñ‚ĞµĞ»Ñ, Ğ±ÑƒÑ…Ğ³Ğ°Ğ»Ñ‚ĞµÑ€Ğ¸Ğ¸, Ñ€ĞµÑĞµĞ¿ÑˆĞµĞ½Ğ° Ğ¸ Ñ‚ĞµÑ…ÑĞ»ÑƒĞ¶Ğ±Ñ‹.',
  'board.badge': 'Живая панель для жильцов', 'board.title': 'Объявления и меню на неделю на одном экране, без входа', 'board.subtitle': 'Панель объекта — самый простой способ делиться объявлениями и меню на неделю с жильцами. Отправьте ссылку, выведите на экран и обновляйте в любой момент.', 'board.f1': 'Опубликованные объявления', 'board.f1d': 'Ваши объявления появляются на панели сразу; редактируйте или скрывайте в один клик.', 'board.f2': 'Меню на неделю', 'board.f2d': 'Меняйте меню из панели; табло обновляется мгновенно, жильцы видят актуальное.', 'board.f3': 'Делитесь без входа', 'board.f3d': 'Ссылка с кодом объекта открывает панель и меню без входа в систему.', 'board.cta': 'Посмотреть пример', 'board.previewTitle': 'Панель объекта', 'board.previewAnn': 'Объявления', 'board.previewMenu': 'Меню на неделю', 'board.sampleAnn': 'Об отключении воды', 'board.sampleAnnBody': 'В корпусе A завтра с 10:00 до 12:00 не будет воды.',
  'pricing.title': 'Ğ¢Ğ°Ñ€Ğ¸Ñ„ Ğ¿Ğ¾Ğ´ Ñ€Ğ°Ğ·Ğ¼ĞµÑ€ Ğ²Ğ°ÑˆĞµĞ³Ğ¾ Ğ¾Ğ±ÑŠĞµĞºÑ‚Ğ°', 'pricing.subtitle': 'ĞŸĞ¾Ğ¿Ñ€Ğ¾Ğ±ÑƒĞ¹Ñ‚Ğµ 7 Ğ´Ğ½ĞµĞ¹ Ğ±ĞµÑĞ¿Ğ»Ğ°Ñ‚Ğ½Ğ¾. Ğ•ÑĞ»Ğ¸ Ğ¿Ğ¾Ğ´Ğ¾Ğ¹Ğ´Ñ‘Ñ‚, Ğ²Ñ‹Ğ±ĞµÑ€ĞµĞ¼ Ñ‚Ğ°Ñ€Ğ¸Ñ„ Ğ²Ğ¼ĞµÑÑ‚Ğµ.',
  'pricing.popular': 'Ğ’Ñ‹Ğ±Ğ¸Ñ€Ğ°ÑÑ‚ Ñ‡Ğ°Ñ‰Ğµ Ğ²ÑĞµĞ³Ğ¾', 'pricing.trial': 'ĞŸÑ€Ğ¾Ğ±Ğ½Ñ‹Ğ¹', 'pricing.monthly': 'ĞœĞµÑÑÑ†', 'pricing.quarterly': '3 Ğ¼ĞµÑÑÑ†Ğ°', 'pricing.semiannual': '6 Ğ¼ĞµÑÑÑ†ĞµĞ²', 'pricing.yearly': 'Ğ“Ğ¾Ğ´',
  'pricing.days': 'Ğ´Ğ½ĞµĞ¹', 'pricing.beds': 'Ğ¼ĞµÑÑ‚', 'pricing.branches': 'Ñ„Ğ¸Ğ»Ğ¸Ğ°Ğ»Ğ¾Ğ²', 'pricing.unlimited': 'Ğ‘ĞµĞ· Ğ¾Ğ³Ñ€Ğ°Ğ½Ğ¸Ñ‡ĞµĞ½Ğ¸Ğ¹',
  'pricing.trialBtn': 'ĞĞ°Ñ‡Ğ°Ñ‚ÑŒ Ğ±ĞµÑĞ¿Ğ»Ğ°Ñ‚Ğ½Ğ¾', 'pricing.contactBtn': 'Ğ¡Ğ¿Ñ€Ğ¾ÑĞ¸Ñ‚ÑŒ Ğ² WhatsApp', 'pricing.note': 'ĞĞ°Ğ¿Ğ¸ÑˆĞ¸Ñ‚Ğµ Ğ½Ğ°Ğ¼ Ğ² WhatsApp, Ñ‡Ñ‚Ğ¾Ğ±Ñ‹ ÑƒĞ·Ğ½Ğ°Ñ‚ÑŒ Ñ†ĞµĞ½Ñ‹ Ğ¸ ÑƒÑĞ»Ğ¾Ğ²Ğ¸Ñ Ğ¾Ğ¿Ğ»Ğ°Ñ‚Ñ‹.',
  'about.title': 'Ğ Ğ½Ğ°Ñ', 'contact.title': 'ĞšĞ¾Ğ½Ñ‚Ğ°ĞºÑ‚Ñ‹', 'contact.hours': 'Ğ§Ğ°ÑÑ‹ Ñ€Ğ°Ğ±Ğ¾Ñ‚Ñ‹', 'contact.address': 'ĞĞ´Ñ€ĞµÑ', 'contact.email': 'Ğ­Ğ». Ğ¿Ğ¾Ñ‡Ñ‚Ğ°', 'contact.phone': 'Ğ¢ĞµĞ»ĞµÑ„Ğ¾Ğ½', 'contact.whatsapp': 'WhatsApp',
  'faq.title': 'Ğ§Ğ°ÑÑ‚Ñ‹Ğµ Ğ²Ğ¾Ğ¿Ñ€Ğ¾ÑÑ‹',
  'faq.q1': 'Ğ¡ĞºĞ¾Ğ»ÑŒĞºĞ¾ Ğ·Ğ°Ğ½Ğ¸Ğ¼Ğ°ĞµÑ‚ Ğ½Ğ°ÑÑ‚Ñ€Ğ¾Ğ¹ĞºĞ°?', 'faq.a1': 'ĞŸĞ°Ğ½ĞµĞ»ÑŒ Ğ³Ğ¾Ñ‚Ğ¾Ğ²Ğ° Ğ¿Ğ¾ÑĞ»Ğµ Ñ€ĞµĞ³Ğ¸ÑÑ‚Ñ€Ğ°Ñ†Ğ¸Ğ¸. Ğ”Ğ¾Ğ±Ğ°Ğ²ÑŒÑ‚Ğµ ĞºĞ¾Ğ¼Ğ½Ğ°Ñ‚Ñ‹ Ğ¸ ĞºĞ¾Ñ€Ğ¿ÑƒÑĞ° Ğ¸ Ğ½Ğ°Ñ‡Ğ½Ğ¸Ñ‚Ğµ Ğ² Ñ‚Ğ¾Ñ‚ Ğ¶Ğµ Ğ´ĞµĞ½ÑŒ.',
  'faq.q2': 'ĞÑƒĞ¶Ğ½Ñ‹ Ğ»Ğ¸ Ğ´Ğ°Ğ½Ğ½Ñ‹Ğµ ĞºĞ°Ñ€Ñ‚Ñ‹ Ğ´Ğ»Ñ Ğ¿Ñ€Ğ¾Ğ±Ğ½Ğ¾Ğ³Ğ¾ Ğ¿ĞµÑ€Ğ¸Ğ¾Ğ´Ğ°?', 'faq.a2': 'ĞĞµÑ‚. Ğ”Ğ»Ñ 7-Ğ´Ğ½ĞµĞ²Ğ½Ğ¾Ğ³Ğ¾ Ğ¿Ñ€Ğ¾Ğ±Ğ½Ğ¾Ğ³Ğ¾ Ğ¿ĞµÑ€Ğ¸Ğ¾Ğ´Ğ° ĞºĞ°Ñ€Ñ‚Ğ° Ğ½Ğµ Ğ½ÑƒĞ¶Ğ½Ğ°. Ğ•ÑĞ»Ğ¸ Ğ¿Ğ¾Ğ´Ğ¾Ğ¹Ğ´Ñ‘Ñ‚, Ğ¿Ñ€Ğ¾ÑÑ‚Ğ¾ ÑĞ²ÑĞ¶Ğ¸Ñ‚ĞµÑÑŒ Ñ Ğ½Ğ°Ğ¼Ğ¸.',
  'faq.q3': 'Ğ“Ğ´Ğµ Ñ…Ñ€Ğ°Ğ½ÑÑ‚ÑÑ Ğ¼Ğ¾Ğ¸ Ğ´Ğ°Ğ½Ğ½Ñ‹Ğµ?', 'faq.a3': 'Ğ”Ğ°Ğ½Ğ½Ñ‹Ğµ Ñ…Ñ€Ğ°Ğ½ÑÑ‚ÑÑ Ğ½Ğ° Ğ½Ğ°ÑˆĞµĞ¼ ÑĞµÑ€Ğ²ĞµÑ€Ğµ Ğ² Ğ¸Ğ·Ğ¾Ğ»Ğ¸Ñ€Ğ¾Ğ²Ğ°Ğ½Ğ½Ğ¾Ğ¼ Ğ¿Ñ€Ğ¾ÑÑ‚Ñ€Ğ°Ğ½ÑÑ‚Ğ²Ğµ Ğ²Ğ°ÑˆĞµĞ³Ğ¾ Ğ¾Ğ±ÑŠĞµĞºÑ‚Ğ°. ĞšĞ°Ğ¶Ğ´Ñ‹Ğ¹ Ğ¾Ğ±ÑŠĞµĞºÑ‚ Ğ²Ğ¸Ğ´Ğ¸Ñ‚ Ñ‚Ğ¾Ğ»ÑŒĞºĞ¾ ÑĞ²Ğ¾Ğ¸ Ğ·Ğ°Ğ¿Ğ¸ÑĞ¸.',
  'faq.q4': 'ĞœĞ¾Ğ¶Ğ½Ğ¾ Ğ»Ğ¸ Ğ¿ĞµÑ€ĞµĞ½ĞµÑÑ‚Ğ¸ Ñ‚ĞµĞºÑƒÑ‰Ğ¸Ğµ Ğ·Ğ°Ğ¿Ğ¸ÑĞ¸?', 'faq.a4': 'ĞŸÑ€Ğ¸ÑˆĞ»Ğ¸Ñ‚Ğµ ÑĞ¿Ğ¸ÑĞºĞ¸ Excel; Ğ¿Ñ€Ğ¸ Ğ½Ğ°ÑÑ‚Ñ€Ğ¾Ğ¹ĞºĞµ Ğ¼Ñ‹ Ğ²Ğ¼ĞµÑÑ‚Ğµ Ğ¸Ğ¼Ğ¿Ğ¾Ñ€Ñ‚Ğ¸Ñ€ÑƒĞµĞ¼ Ğ´Ğ°Ğ½Ğ½Ñ‹Ğµ ÑÑ‚ÑƒĞ´ĞµĞ½Ñ‚Ğ¾Ğ² Ğ¸ ĞºĞ¾Ğ¼Ğ½Ğ°Ñ‚.',
  'faq.q5': 'ĞœĞ¾Ğ¶Ğ½Ğ¾ Ğ»Ğ¸ Ğ¿ĞµÑ‡Ğ°Ñ‚Ğ°Ñ‚ÑŒ ÑÑ‡ĞµÑ‚Ğ° Ğ¸ Ğ´Ğ¾Ğ³Ğ¾Ğ²Ğ¾Ñ€Ñ‹?', 'faq.a5': 'Ğ”Ğ°. Ğ”Ğ¾Ğ³Ğ¾Ğ²Ğ¾Ñ€Ñ‹ Ğ¿Ñ€Ğ¾Ğ¶Ğ¸Ğ²Ğ°Ğ½Ğ¸Ñ Ğ¸ ĞºĞ²Ğ¸Ñ‚Ğ°Ğ½Ñ†Ğ¸Ğ¸ Ğ¼Ğ¾Ğ¶Ğ½Ğ¾ ÑĞºĞ°Ñ‡Ğ°Ñ‚ÑŒ Ğ² PDF Ğ¸Ğ· Ğ¿Ğ°Ğ½ĞµĞ»Ğ¸.',
  'cta.title': 'ĞĞ°Ñ‡Ğ½Ğ¸Ñ‚Ğµ ÑĞµĞ³Ğ¾Ğ´Ğ½Ñ, Ñ€Ğ°Ğ±Ğ¾Ñ‚Ğ°Ğ¹Ñ‚Ğµ ÑĞ¿Ğ¾ĞºĞ¾Ğ¹Ğ½Ğ¾ Ğ·Ğ°Ğ²Ñ‚Ñ€Ğ°.', 'cta.subtitle': '7 Ğ´Ğ½ĞµĞ¹ Ğ±ĞµÑĞ¿Ğ»Ğ°Ñ‚Ğ½Ğ¾. Ğ‘ĞµĞ· ĞºĞ°Ñ€Ñ‚Ñ‹ Ğ¸ Ğ¾Ğ±ÑĞ·Ğ°Ñ‚ĞµĞ»ÑŒÑÑ‚Ğ².', 'cta.button': 'Ğ¡Ğ¾Ğ·Ğ´Ğ°Ñ‚ÑŒ Ğ±ĞµÑĞ¿Ğ»Ğ°Ñ‚Ğ½Ñ‹Ğ¹ Ğ°ĞºĞºĞ°ÑƒĞ½Ñ‚',
  'footer.tagline': 'Ğ¡Ğ¿Ğ¾ĞºĞ¾Ğ¹Ğ½Ğ°Ñ Ğ¸ Ğ¿Ğ¾Ğ½ÑÑ‚Ğ½Ğ°Ñ Ğ¿Ğ°Ğ½ĞµĞ»ÑŒ ÑƒĞ¿Ñ€Ğ°Ğ²Ğ»ĞµĞ½Ğ¸Ñ Ğ´Ğ»Ñ Ğ¾Ğ±Ñ‰ĞµĞ¶Ğ¸Ñ‚Ğ¸Ğ¹ Ğ¸ Ğ°Ğ¿Ğ°Ñ€Ñ‚Ğ°Ğ¼ĞµĞ½Ñ‚Ğ¾Ğ².', 'footer.product': 'ĞŸÑ€Ğ¾Ğ´ÑƒĞºÑ‚', 'footer.legal': 'ĞŸÑ€Ğ°Ğ²Ğ¾Ğ²Ğ°Ñ Ğ¸Ğ½Ñ„Ğ¾Ñ€Ğ¼Ğ°Ñ†Ğ¸Ñ', 'footer.contact': 'ĞšĞ¾Ğ½Ñ‚Ğ°ĞºÑ‚Ñ‹',
  'footer.rights': 'Ğ’ÑĞµ Ğ¿Ñ€Ğ°Ğ²Ğ° Ğ·Ğ°Ñ‰Ğ¸Ñ‰ĞµĞ½Ñ‹.', 'footer.cookies': 'ĞĞ°ÑÑ‚Ñ€Ğ¾Ğ¹ĞºĞ¸ cookie', 'footer.kvkk': 'Ğ£Ğ²ĞµĞ´Ğ¾Ğ¼Ğ»ĞµĞ½Ğ¸Ğµ Ğ¾ Ğ·Ğ°Ñ‰Ğ¸Ñ‚Ğµ Ğ´Ğ°Ğ½Ğ½Ñ‹Ñ…', 'footer.privacy': 'ĞŸĞ¾Ğ»Ğ¸Ñ‚Ğ¸ĞºĞ° ĞºĞ¾Ğ½Ñ„Ğ¸Ğ´ĞµĞ½Ñ†Ğ¸Ğ°Ğ»ÑŒĞ½Ğ¾ÑÑ‚Ğ¸', 'footer.terms': 'Ğ£ÑĞ»Ğ¾Ğ²Ğ¸Ñ Ğ¸ÑĞ¿Ğ¾Ğ»ÑŒĞ·Ğ¾Ğ²Ğ°Ğ½Ğ¸Ñ', 'footer.cookiePolicy': 'ĞŸĞ¾Ğ»Ğ¸Ñ‚Ğ¸ĞºĞ° cookie',
  'auth.loginTitle': 'Ğ¡ Ğ²Ğ¾Ğ·Ğ²Ñ€Ğ°Ñ‰ĞµĞ½Ğ¸ĞµĞ¼', 'auth.loginSubtitle': 'Ğ’Ğ¾Ğ¹Ğ´Ğ¸Ñ‚Ğµ Ğ² Ğ¿Ğ°Ğ½ĞµĞ»ÑŒ Ğ²Ğ°ÑˆĞµĞ³Ğ¾ Ğ¾Ğ±ÑŠĞµĞºÑ‚Ğ°.', 'auth.identifier': 'Ğ˜Ğ¼Ñ Ğ¿Ğ¾Ğ»ÑŒĞ·Ğ¾Ğ²Ğ°Ñ‚ĞµĞ»Ñ Ğ¸Ğ»Ğ¸ e-mail', 'auth.password': 'ĞŸĞ°Ñ€Ğ¾Ğ»ÑŒ',
  'auth.loginBtn': 'Ğ’Ğ¾Ğ¹Ñ‚Ğ¸', 'auth.noAccount': 'ĞĞµÑ‚ Ğ°ĞºĞºĞ°ÑƒĞ½Ñ‚Ğ°?', 'auth.register': 'ĞŸĞ¾Ğ¿Ñ€Ğ¾Ğ±Ğ¾Ğ²Ğ°Ñ‚ÑŒ Ğ±ĞµÑĞ¿Ğ»Ğ°Ñ‚Ğ½Ğ¾', 'auth.show': 'ĞŸĞ¾ĞºĞ°Ğ·Ğ°Ñ‚ÑŒ', 'auth.hide': 'Ğ¡ĞºÑ€Ñ‹Ñ‚ÑŒ',
  'auth.story': 'ĞŸĞµÑ€ĞµĞ²ĞµĞ´Ğ¸Ñ‚Ğµ Ğ¾Ğ±ÑŠĞµĞºÑ‚ Ğ² Ñ†Ğ¸Ñ„Ñ€Ğ¾Ğ²Ğ¾Ğ¹ Ñ„Ğ¾Ñ€Ğ¼Ğ°Ñ‚', 'auth.storyDesc': 'Ğ¡Ğ¼Ğ¾Ñ‚Ñ€Ğ¸Ñ‚Ğµ Ğ·Ğ°Ğ½ÑÑ‚Ğ¾ÑÑ‚ÑŒ, Ğ¿Ğ»Ğ°Ñ‚ĞµĞ¶Ğ¸ Ğ¸ Ğ¶ÑƒÑ€Ğ½Ğ°Ğ» Ğ²Ñ…Ğ¾Ğ´Ğ¾Ğ² Ğ½Ğ° Ğ¾Ğ´Ğ½Ğ¾Ğ¼ ÑĞºÑ€Ğ°Ğ½Ğµ. Ğ”Ğ°Ğ½Ğ½Ñ‹Ğµ Ğ¸Ğ·Ğ¾Ğ»Ğ¸Ñ€Ğ¾Ğ²Ğ°Ğ½Ñ‹ Ğ´Ğ»Ñ Ğ²Ğ°ÑˆĞµĞ³Ğ¾ Ğ¾Ğ±ÑŠĞµĞºÑ‚Ğ°.', 'auth.security': 'Ğ’Ğ°ÑˆĞ¸ Ğ´Ğ°Ğ½Ğ½Ñ‹Ğµ Ñ…Ñ€Ğ°Ğ½ÑÑ‚ÑÑ Ğ² Ğ¸Ğ·Ğ¾Ğ»Ğ¸Ñ€Ğ¾Ğ²Ğ°Ğ½Ğ½Ğ¾Ğ¼ Ğ¿Ñ€Ğ¾ÑÑ‚Ñ€Ğ°Ğ½ÑÑ‚Ğ²Ğµ Ğ²Ğ°ÑˆĞµĞ³Ğ¾ Ğ¾Ğ±ÑŠĞµĞºÑ‚Ğ°.',
  'register.title': 'ĞŸĞ¾Ğ¿Ñ€Ğ¾Ğ±ÑƒĞ¹Ñ‚Ğµ 7 Ğ´Ğ½ĞµĞ¹ Ğ±ĞµÑĞ¿Ğ»Ğ°Ñ‚Ğ½Ğ¾', 'register.subtitle': 'Ğ‘ĞµĞ· ĞºĞ°Ñ€Ñ‚Ñ‹. Ğ¡Ğ¾Ğ·Ğ´Ğ°Ğ¹Ñ‚Ğµ Ğ°ĞºĞºĞ°ÑƒĞ½Ñ‚, Ğ¿Ğ°Ğ½ĞµĞ»ÑŒ Ğ³Ğ¾Ñ‚Ğ¾Ğ²Ğ° Ğ² Ñ‚Ğ¾Ñ‚ Ğ¶Ğµ Ğ´ĞµĞ½ÑŒ.', 'register.business': 'ĞĞ°Ğ·Ğ²Ğ°Ğ½Ğ¸Ğµ Ğ¾Ğ±ÑŠĞµĞºÑ‚Ğ°', 'register.username': 'Ğ˜Ğ¼Ñ Ğ¿Ğ¾Ğ»ÑŒĞ·Ğ¾Ğ²Ğ°Ñ‚ĞµĞ»Ñ', 'register.email': 'Ğ­Ğ». Ğ¿Ğ¾Ñ‡Ñ‚Ğ°', 'register.phone': 'Ğ¢ĞµĞ»ĞµÑ„Ğ¾Ğ½', 'register.city': 'Ğ“Ğ¾Ñ€Ğ¾Ğ´', 'register.password': 'ĞŸĞ°Ñ€Ğ¾Ğ»ÑŒ', 'register.kvkk': 'Ğ¯ Ğ¿Ñ€Ğ¾Ñ‡Ğ¸Ñ‚Ğ°Ğ» Ğ¸ Ğ¿Ñ€Ğ¸Ğ½Ğ¸Ğ¼Ğ°Ñ Ğ£Ğ²ĞµĞ´Ğ¾Ğ¼Ğ»ĞµĞ½Ğ¸Ğµ Ğ¾ Ğ·Ğ°Ñ‰Ğ¸Ñ‚Ğµ Ğ´Ğ°Ğ½Ğ½Ñ‹Ñ….', 'register.submit': 'Ğ¡Ğ¾Ğ·Ğ´Ğ°Ñ‚ÑŒ Ğ°ĞºĞºĞ°ÑƒĞ½Ñ‚', 'register.haveAccount': 'Ğ£Ğ¶Ğµ ĞµÑÑ‚ÑŒ Ğ°ĞºĞºĞ°ÑƒĞ½Ñ‚?', 'register.login': 'Ğ’Ğ¾Ğ¹Ñ‚Ğ¸',
  'cookie.text': 'ĞœÑ‹ Ğ¸ÑĞ¿Ğ¾Ğ»ÑŒĞ·ÑƒĞµĞ¼ Ğ¾Ğ±ÑĞ·Ğ°Ñ‚ĞµĞ»ÑŒĞ½Ñ‹Ğµ cookie Ğ´Ğ»Ñ ÑĞµÑÑĞ¸Ğ¸ Ğ¸ Ğ±ĞµĞ·Ğ¾Ğ¿Ğ°ÑĞ½Ğ¾ÑÑ‚Ğ¸. Ğ¡ Ğ²Ğ°ÑˆĞµĞ³Ğ¾ ÑĞ¾Ğ³Ğ»Ğ°ÑĞ¸Ñ Ğ¼Ğ¾Ğ¶ĞµĞ¼ Ğ¸ÑĞ¿Ğ¾Ğ»ÑŒĞ·Ğ¾Ğ²Ğ°Ñ‚ÑŒ Ğ°Ğ½Ğ°Ğ»Ğ¸Ñ‚Ğ¸Ñ‡ĞµÑĞºĞ¸Ğµ cookie Ğ´Ğ»Ñ ÑƒĞ»ÑƒÑ‡ÑˆĞµĞ½Ğ¸Ñ Ğ¾Ğ¿Ñ‹Ñ‚Ğ°.', 'cookie.accept': 'ĞŸÑ€Ğ¸Ğ½ÑÑ‚ÑŒ Ğ²ÑĞµ', 'cookie.essential': 'Ğ¢Ğ¾Ğ»ÑŒĞºĞ¾ Ğ¾Ğ±ÑĞ·Ğ°Ñ‚ĞµĞ»ÑŒĞ½Ñ‹Ğµ', 'cookie.settings': 'ĞĞ°ÑÑ‚Ñ€Ğ¾Ğ¹ĞºĞ¸ cookie',
  'legal.back': 'ĞĞ° Ğ³Ğ»Ğ°Ğ²Ğ½ÑƒÑ', 'legal.binding': 'Ğ®Ñ€Ğ¸Ğ´Ğ¸Ñ‡ĞµÑĞºĞ¸ Ğ¾Ğ±ÑĞ·Ğ°Ñ‚ĞµĞ»ÑŒĞ½Ğ°Ñ Ğ²ĞµÑ€ÑĞ¸Ñ Ñ‚ĞµĞºÑÑ‚Ğ° â€” Ğ½Ğ° Ñ‚ÑƒÑ€ĞµÑ†ĞºĞ¾Ğ¼ ÑĞ·Ñ‹ĞºĞµ.', 'legal.kvkk': 'Ğ£Ğ²ĞµĞ´Ğ¾Ğ¼Ğ»ĞµĞ½Ğ¸Ğµ Ğ¾ Ğ·Ğ°Ñ‰Ğ¸Ñ‚Ğµ Ğ´Ğ°Ğ½Ğ½Ñ‹Ñ…', 'legal.cookie': 'ĞŸĞ¾Ğ»Ğ¸Ñ‚Ğ¸ĞºĞ° cookie', 'legal.privacy': 'ĞŸĞ¾Ğ»Ğ¸Ñ‚Ğ¸ĞºĞ° ĞºĞ¾Ğ½Ñ„Ğ¸Ğ´ĞµĞ½Ñ†Ğ¸Ğ°Ğ»ÑŒĞ½Ğ¾ÑÑ‚Ğ¸', 'legal.terms': 'Ğ£ÑĞ»Ğ¾Ğ²Ğ¸Ñ Ğ¸ÑĞ¿Ğ¾Ğ»ÑŒĞ·Ğ¾Ğ²Ğ°Ğ½Ğ¸Ñ',
  'common.loading': 'Ğ—Ğ°Ğ³Ñ€ÑƒĞ·ĞºĞ°â€¦', 'common.error': 'Ğ§Ñ‚Ğ¾-Ñ‚Ğ¾ Ğ¿Ğ¾ÑˆĞ»Ğ¾ Ğ½Ğµ Ñ‚Ğ°Ğº.', 'common.backHome': 'Ğ“Ğ»Ğ°Ğ²Ğ½Ğ°Ñ',
};

const DICTS: Record<Lang, Dict> = { tr, en, ar, de, ru };

interface I18nCtx {
  lang: Lang;
  setLang: (l: Lang) => void;
  t: (key: string) => string;
  dir: 'ltr' | 'rtl';
}

const I18nContext = createContext<I18nCtx>({ lang: 'tr', setLang: () => {}, t: (k) => k, dir: 'ltr' });

export function I18nProvider({ children }: { children: React.ReactNode }) {
  const [lang, setLangState] = useState<Lang>(() => {
    const saved = localStorage.getItem('polimersoft_lang') as Lang | null;
    return saved && DICTS[saved] ? saved : 'tr';
  });

  const setLang = (l: Lang) => {
    setLangState(l);
    localStorage.setItem('polimersoft_lang', l);
  };

  useEffect(() => {
    document.documentElement.lang = lang;
    document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';
  }, [lang]);

  const value = useMemo<I18nCtx>(() => {
    const dir = lang === 'ar' ? 'rtl' : 'ltr';
    return {
      lang,
      setLang,
      dir,
      t: (key: string) => DICTS[lang][key] ?? DICTS.tr[key] ?? key,
    };
  }, [lang]);

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export const useI18n = () => useContext(I18nContext);
