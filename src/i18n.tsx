import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';

export type Lang = 'tr' | 'en' | 'ar' | 'de' | 'ru';

export const LANGS: { code: Lang; label: string; flag: string }[] = [
  { code: 'tr', label: 'Türkçe', flag: '🇹🇷' },
  { code: 'en', label: 'English', flag: '🇬🇧' },
  { code: 'ar', label: 'العربية', flag: '🇸🇦' },
  { code: 'de', label: 'Deutsch', flag: '🇩🇪' },
  { code: 'ru', label: 'Русский', flag: '🇷🇺' },
];

type Dict = Record<string, string>;

const tr: Dict = {
  'nav.features': 'Özellikler', 'nav.modules': 'Modüller', 'nav.pricing': 'Paketler', 'nav.faq': 'SSS', 'nav.contact': 'İletişim',
  'nav.login': 'Giriş Yap', 'nav.trial': 'Ücretsiz Dene', 'nav.super': 'Süper Admin',
  'hero.badge': 'Apart ve yurt işletmeleri için tek panel',
  'hero.title1': 'Defteri bırakın,', 'hero.title2': 'işletmenizi tek ekrandan yönetin.',
  'hero.subtitle': 'Oda ve yatak doluluğu, taksitler, giriş-çıkış kayıtları, bakım talepleri ve raporlar. Dağınık tablolar yerine sakin, okunur bir çalışma alanı.',
  'hero.cta1': '7 gün ücretsiz başla', 'hero.cta2': 'Nasıl çalışır?',
  'hero.stat1': 'Yönetilen yatak', 'hero.stat1v': '12.000+', 'hero.stat2': 'Kurulum süresi', 'hero.stat2v': '10 dk', 'hero.stat3': 'Veri güvenliği', 'hero.stat3v': 'KVKK uyumlu',
  'preview.title': 'Doluluk Haritası', 'preview.occupancy': 'Dolu yatak', 'preview.empty': 'Boş yatak', 'preview.reserved': 'Rezerve',
  'preview.payments': 'Taksit Özeti', 'preview.collected': 'Tahsil edilen', 'preview.pending': 'Bekleyen', 'preview.overdue': 'Geciken',
  'modules.title': 'İşletmenizin ihtiyacı olan her modül', 'modules.subtitle': 'Yeni bir sisteme alışmak zorunda kalmadan, günlük işinizi tek akışta toplayın.',
  'm1.title': 'Oda, kat ve yatak haritası', 'm1.desc': 'Blok ve kat bazında doluluk durumunu renklerle görün, boş yatağa tek tıkla yerleştirin.',
  'm2.title': 'Kayıt ve dijital sözleşme', 'm2.desc': 'Kimlik, veli ve acil durum bilgilerini kaydedin; barınma sözleşmesini PDF olarak üretin.',
  'm3.title': 'Taksit ve tahsilat takibi', 'm3.desc': 'Konaklama ücretini taksitlere bölün, ödenen ve geciken tutarları izleyin, makbuz kesin.',
  'm4.title': 'WhatsApp ve SMS hatırlatma', 'm4.desc': 'Vadesi yaklaşan taksitler için öğrenciye veya veliye tek tıkla hazır mesaj gönderin.',
  'm5.title': 'Arıza, bakım ve demirbaş', 'm5.desc': 'Oda arızalarını, bakım taleplerini ve demirbaş zimmetlerini aynı yerden yönetin.',
  'm6.title': 'Giriş-çıkış ve izin takibi', 'm6.desc': 'Hafta sonu izinlerini, giriş-çıkış saatlerini ve geç girişleri güvenlik ekranından kaydedin.',
  'm7.title': 'Kasa, gelir-gider ve rapor', 'm7.desc': 'Aylık tahsilatı, giderleri, net kârı ve doluluk oranını grafiklerle görün, Excel’e aktarın.',
  'm8.title': 'Personel ve yetki yönetimi', 'm8.desc': 'Müdür, muhasebe, danışma ve teknik personel için rol bazlı erişim tanımlayın.',
  'board.badge': 'Sakinler için canlı pano', 'board.title': 'Duyurular ve yemek listesi tek ekranda, giriş gerekmez', 'board.subtitle': 'Tesis panosu; güncel duyuruları ve haftalık yemek listesini sakinlerle paylaşmanın en kolay yolu. Bağlantıyı gönder, kiosk ekranına koy, dilediğin an güncelle.', 'board.f1': 'Yayınlanan duyurular', 'board.f1d': 'Oluşturduğun duyurular onay bekletmeden panoya düşer; düzenle veya pasife al.', 'board.f2': 'Haftalık yemek listesi', 'board.f2d': 'Menüyü panelden düzenle; pano anında güncellenir, sakinler hep günceli görür.', 'board.f3': 'Girişsiz paylaşılabilir', 'board.f3d': 'İşletme koduna özel bağlantı ile sakinler giriş yapmadan pano ve menüyü görür.', 'board.cta': 'Örnek panoyu gör', 'board.previewTitle': 'Tesis Panosu', 'board.previewAnn': 'Duyurular', 'board.previewMenu': 'Haftalık Yemek Listesi', 'board.sampleAnn': 'Su kesintisi hakkında', 'board.sampleAnnBody': 'Yarın 10:00–12:00 arası A Blok su kesintisi yaşanacaktır.',
  'pricing.title': 'İşletmenizin boyutuna göre paket', 'pricing.subtitle': 'Önce 7 gün ücretsiz deneyin. Devam etmek isterseniz size uygun paketi birlikte seçelim.',
  'pricing.popular': 'En çok tercih edilen', 'pricing.trial': 'Deneme', 'pricing.monthly': 'Aylık', 'pricing.quarterly': '3 Aylık', 'pricing.semiannual': '6 Aylık', 'pricing.yearly': 'Yıllık',
  'pricing.days': 'gün', 'pricing.beds': 'yatak', 'pricing.branches': 'şube', 'pricing.unlimited': 'Sınırsız',
  'pricing.trialBtn': 'Ücretsiz başla', 'pricing.contactBtn': 'WhatsApp’tan bilgi al', 'pricing.note': 'Fiyatlar, KDV dahil tutarlar ve ön bilgilendirme satın alma öncesinde iletilir; sitede online ödeme yapılmaz. Abonelik otomatik yenilenmez; iptal ve iade talepleriniz için info@polimersoft.com veya WhatsApp’tan bize ulaşabilirsiniz.',
  'about.title': 'Hakkımızda', 'contact.title': 'İletişim', 'contact.hours': 'Çalışma saatleri', 'contact.address': 'Adres', 'contact.email': 'E-posta', 'contact.phone': 'Telefon', 'contact.whatsapp': 'WhatsApp',
  'faq.title': 'Sık sorulan sorular',
  'faq.q1': 'Kurulum ne kadar sürer?', 'faq.a1': 'Kayıt olduktan sonra panel hazırdır. Oda ve bloklarınızı girip aynı gün kullanmaya başlayabilirsiniz.',
  'faq.q2': 'Deneme süresinde kart bilgisi istiyor musunuz?', 'faq.a2': 'Hayır. 7 günlük deneme için kart bilgisi istemiyoruz; deneme sonunda devam etmek isterseniz bizimle iletişime geçersiniz.',
  'faq.q3': 'Verilerim nerede tutuluyor?', 'faq.a3': 'Veriler kendi sunucumuzda, işletmenize ayrılmış izole bir alanda tutulur. Her işletme yalnızca kendi kayıtlarını görür.',
  'faq.q4': 'Mevcut kayıtlarımızı taşıyabilir miyiz?', 'faq.a4': 'Excel listelerinizi bize iletin; kurulum sırasında öğrenci ve oda kayıtlarınızı birlikte içeri aktaralım.',
  'faq.q5': 'Fatura ve sözleşme çıktısı alabilir miyiz?', 'faq.a5': 'Evet. Barınma sözleşmesi ve tahsilat makbuzu panelden PDF olarak indirilebilir.',
  'cta.title': 'Bugün başlayın, yarın düzenli çalışın.', 'cta.subtitle': '7 gün ücretsiz deneme. Kart bilgisi yok, taahhüt yok.', 'cta.button': 'Ücretsiz hesap oluştur',
  'footer.tagline': 'Apart ve yurt işletmeleri için sakin, okunur bir yönetim paneli.', 'footer.product': 'Ürün', 'footer.legal': 'Yasal', 'footer.contact': 'İletişim',
  'footer.rights': 'Tüm hakları saklıdır.', 'footer.cookies': 'Çerez Ayarları', 'footer.kvkk': 'KVKK Aydınlatma Metni', 'footer.privacy': 'Gizlilik Politikası', 'footer.terms': 'Kullanım Koşulları', 'footer.cookiePolicy': 'Çerez Politikası',
  'auth.loginTitle': 'Tekrar hoş geldiniz', 'auth.loginSubtitle': 'İşletme panelinize giriş yapın.', 'auth.identifier': 'Kullanıcı adı veya e-posta', 'auth.password': 'Şifre',
  'auth.loginBtn': 'Giriş yap', 'auth.noAccount': 'Hesabınız yok mu?', 'auth.register': 'Ücretsiz deneyin', 'auth.show': 'Göster', 'auth.hide': 'Gizle',
  'auth.story': 'Barınma işletmesini dijitalleştirin', 'auth.storyDesc': 'Doluluk, tahsilat ve giriş-çıkış kayıtlarını tek ekranda görün. Verileriniz işletmenize özel ve izole tutulur.', 'auth.security': 'Verileriniz işletmenize özel izole alanda saklanır.',
  'register.title': '7 gün ücretsiz deneyin', 'register.subtitle': 'Kart bilgisi istemiyoruz. Hesabınızı oluşturun, panel aynı gün hazır.', 'register.business': 'İşletme adı', 'register.username': 'Kullanıcı adı', 'register.email': 'E-posta', 'register.phone': 'Telefon', 'register.city': 'Şehir', 'register.password': 'Şifre', 'register.kvkk': 'KVKK Aydınlatma Metni’ni okudum, aydınlatıldım.', 'register.submit': 'Hesabı oluştur', 'register.haveAccount': 'Zaten hesabınız var mı?', 'register.login': 'Giriş yap',
  'auth.googleBtn': 'Google ile devam et', 'auth.or': 'veya', 'auth.googleKvkk': 'Google ile devam ederek ad, e-posta ve profil bilgilerinizin hesap oluşturma amacıyla işlenmesini kabul edersiniz; KVKK Aydınlatma Metni geçerlidir.',
  'auth.oauth.disabled': 'Google ile giriş şu an kullanılamıyor.', 'auth.oauth.denied': 'Google ile giriş iptal edildi.', 'auth.oauth.state': 'Google giriş oturumu doğrulanamadı. Lütfen tekrar deneyin.', 'auth.oauth.token': 'Google ile giriş yapılamadı. Lütfen tekrar deneyin.', 'auth.oauth.email': 'Google hesabınızın e-posta adresi doğrulanmamış.', 'auth.oauth.inactive': 'Google ile giriş yapılamadı: hesap pasif olabilir.', 'auth.oauth.signup': 'Google hesabıyla kayıt tamamlanamadı. Lütfen tekrar deneyin.', 'auth.oauth.generic': 'Google ile giriş yapılamadı. Lütfen tekrar deneyin.',
  'cookie.text': 'Oturum ve güvenlik için zorunlu çerezler kullanıyoruz. Onayınızla deneyimi iyileştiren analitik çerezlere de izin verebilirsiniz.', 'cookie.accept': 'Tümünü kabul et', 'cookie.essential': 'Sadece zorunlu çerezler', 'cookie.settings': 'Çerez ayarları',
  'legal.back': 'Anasayfaya dön', 'legal.binding': 'Yasal metnin bağlayıcı sürümü Türkçe’dir.', 'legal.kvkk': 'KVKK Aydınlatma Metni', 'legal.cookie': 'Çerez Politikası', 'legal.privacy': 'Gizlilik Politikası', 'legal.terms': 'Kullanım Koşulları',
  'common.loading': 'Yükleniyor…', 'common.error': 'Bir şeyler ters gitti.', 'common.backHome': 'Anasayfa',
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
  'register.title': 'Try 7 days free', 'register.subtitle': 'No card required. Create your account and the panel is ready the same day.', 'register.business': 'Business name', 'register.username': 'Username', 'register.email': 'Email', 'register.phone': 'Phone', 'register.city': 'City', 'register.password': 'Password', 'register.kvkk': 'I have read the Data Protection Notice and been informed.', 'register.submit': 'Create account', 'register.haveAccount': 'Already have an account?', 'register.login': 'Sign in',
  'auth.googleBtn': 'Continue with Google', 'auth.or': 'or', 'auth.googleKvkk': 'By continuing with Google, you agree that your name, email and profile information are processed to create your account under the Data Protection Notice.',
  'auth.oauth.disabled': 'Google sign-in is currently unavailable.', 'auth.oauth.denied': 'Google sign-in was cancelled.', 'auth.oauth.state': 'Google sign-in session could not be verified. Please try again.', 'auth.oauth.token': 'Could not sign in with Google. Please try again.', 'auth.oauth.email': 'Your Google account email address is not verified.', 'auth.oauth.inactive': 'Could not sign in with Google: the account may be inactive.', 'auth.oauth.signup': 'Could not create an account with Google. Please try again.', 'auth.oauth.generic': 'Could not sign in with Google. Please try again.',
  'cookie.text': 'We use essential cookies for session and security. With your consent we may also use analytics cookies that improve the experience.', 'cookie.accept': 'Accept all', 'cookie.essential': 'Essential only', 'cookie.settings': 'Cookie settings',
  'legal.back': 'Back to home', 'legal.binding': 'The binding version of the legal text is in Turkish.', 'legal.kvkk': 'Data Protection Notice', 'legal.cookie': 'Cookie Policy', 'legal.privacy': 'Privacy Policy', 'legal.terms': 'Terms of Use',
  'common.loading': 'Loading…', 'common.error': 'Something went wrong.', 'common.backHome': 'Home',
};

const de: Dict = {
  'nav.features': 'Funktionen', 'nav.modules': 'Module', 'nav.pricing': 'Pakete', 'nav.faq': 'FAQ', 'nav.contact': 'Kontakt',
  'nav.login': 'Anmelden', 'nav.trial': 'Kostenlos testen', 'nav.super': 'Super-Admin',
  'hero.badge': 'Ein Panel für Wohnheime und Apartments',
  'hero.title1': 'Tabellen beiseite.', 'hero.title2': 'Verwalten Sie Ihren Betrieb auf einem Bildschirm.',
  'hero.subtitle': 'Belegung, Raten, Ein- und Ausgänge, Wartungsanfragen und Berichte. Ein ruhiger, lesbarer Arbeitsbereich statt verstreuter Tabellen.',
  'hero.cta1': '7 Tage kostenlos', 'hero.cta2': 'So funktioniert es',
  'hero.stat1': 'Verwaltete Betten', 'hero.stat1v': '12.000+', 'hero.stat2': 'Einrichtung', 'hero.stat2v': '10 Min.', 'hero.stat3': 'Datensicherheit', 'hero.stat3v': 'DSGVO-konform',
  'preview.title': 'Belegungskarte', 'preview.occupancy': 'Belegt', 'preview.empty': 'Frei', 'preview.reserved': 'Reserviert',
  'preview.payments': 'Ratenübersicht', 'preview.collected': 'Eingezogen', 'preview.pending': 'Offen', 'preview.overdue': 'Überfällig',
  'modules.title': 'Alle Module, die Ihr Betrieb braucht', 'modules.subtitle': 'Bringen Sie Ihre tägliche Arbeit in einen Ablauf, ohne ein neues System zu lernen.',
  'm1.title': 'Zimmer-, Etagen- und Bettkarte', 'm1.desc': 'Sehen Sie die Belegung nach Block und Etage und weisen Sie ein freies Bett mit einem Klick zu.',
  'm2.title': 'Anmeldung und digitaler Vertrag', 'm2.desc': 'Speichern Sie Ausweis-, Erziehungsberechtigten- und Notfalldaten; erstellen Sie den Wohnvertrag als PDF.',
  'm3.title': 'Raten und Zahlungseingang', 'm3.desc': 'Teilen Sie die Unterkunftsgebühr in Raten, verfolgen Sie bezahlte und überfällige Beträge und erstellen Sie Quittungen.',
  'm4.title': 'WhatsApp- und SMS-Erinnerungen', 'm4.desc': 'Senden Sie mit einem Klick eine fertige Nachricht an Studierende oder Erziehungsberechtigte.',
  'm5.title': 'Störungen, Wartung und Inventar', 'm5.desc': 'Verwalten Sie Zimmerstörungen, Wartungsanfragen und zugewiesenes Inventar an einem Ort.',
  'm6.title': 'Ein-, Ausgang und Beurlaubung', 'm6.desc': 'Erfassen Sie Wochenendurlaub, Ein- und Ausgangszeiten und Verspätungen am Sicherheitsbildschirm.',
  'm7.title': 'Kasse, Einnahmen und Berichte', 'm7.desc': 'Sehen Sie Einzahlungen, Ausgaben, Nettogewinn und Belegung als Diagramme und exportieren Sie nach Excel.',
  'm8.title': 'Personal und Berechtigungen', 'm8.desc': 'Definieren Sie rollenbasierte Zugriffe für Leitung, Buchhaltung, Empfang und Technik.',
  'board.badge': 'Eine Live-Tafel für Bewohner', 'board.title': 'Mitteilungen und Wochenmenü auf einem Bildschirm, ohne Anmeldung', 'board.subtitle': 'Die Betriebstafel ist der einfachste Weg, aktuelle Mitteilungen und das Wochenmenü mit Bewohnern zu teilen. Link senden, auf einen Kiosk-Bildschirm legen, jederzeit aktualisieren.', 'board.f1': 'Veröffentlichte Mitteilungen', 'board.f1d': 'Mitteilungen erscheinen sofort auf der Tafel; mit einem Klick bearbeiten oder ausblenden.', 'board.f2': 'Wochenmenü', 'board.f2d': 'Menü im Panel bearbeiten; die Tafel aktualisiert sich sofort, Bewohner sehen immer das Neueste.', 'board.f3': 'Ohne Anmeldung teilbar', 'board.f3d': 'Ein Link mit Betriebscode zeigt Bewohnern Tafel und Menü ohne Anmeldung.', 'board.cta': 'Beispieltafel ansehen', 'board.previewTitle': 'Betriebstafel', 'board.previewAnn': 'Mitteilungen', 'board.previewMenu': 'Wochenmenü', 'board.sampleAnn': 'Zur Wasserabschaltung', 'board.sampleAnnBody': 'Block A hat morgen von 10:00 bis 12:00 Uhr kein Wasser.',
  'pricing.title': 'Ein Paket, das zu Ihrem Betrieb passt', 'pricing.subtitle': 'Testen Sie 7 Tage kostenlos. Wenn es passt, wählen wir gemeinsam das richtige Paket.',
  'pricing.popular': 'Am häufigsten gewählt', 'pricing.trial': 'Test', 'pricing.monthly': 'Monatlich', 'pricing.quarterly': '3 Monate', 'pricing.semiannual': '6 Monate', 'pricing.yearly': 'Jährlich',
  'pricing.days': 'Tage', 'pricing.beds': 'Betten', 'pricing.branches': 'Standorte', 'pricing.unlimited': 'Unbegrenzt',
  'pricing.trialBtn': 'Kostenlos starten', 'pricing.contactBtn': 'Auf WhatsApp fragen', 'pricing.note': 'Kontaktieren Sie uns per WhatsApp für Preise und Zahlungsbedingungen.',
  'about.title': 'Über uns', 'contact.title': 'Kontakt', 'contact.hours': 'Arbeitszeiten', 'contact.address': 'Adresse', 'contact.email': 'E-Mail', 'contact.phone': 'Telefon', 'contact.whatsapp': 'WhatsApp',
  'faq.title': 'Häufige Fragen',
  'faq.q1': 'Wie lange dauert die Einrichtung?', 'faq.a1': 'Das Panel ist nach der Registrierung bereit. Tragen Sie Zimmer und Blöcke ein und starten Sie noch am selben Tag.',
  'faq.q2': 'Brauche ich Kartendaten für die Testphase?', 'faq.a2': 'Nein. Für die 7-tägige Testphase sind keine Kartendaten nötig. Wenn es passt, melden Sie sich einfach bei uns.',
  'faq.q3': 'Wo liegen meine Daten?', 'faq.a3': 'Die Daten liegen auf unserem eigenen Server in einem isolierten Bereich für Ihren Betrieb. Jeder Betrieb sieht nur seine eigenen Datensätze.',
  'faq.q4': 'Können bestehende Daten übernommen werden?', 'faq.a4': 'Senden Sie uns Ihre Excel-Listen; bei der Einrichtung importieren wir Studierenden- und Zimmereinträge gemeinsam.',
  'faq.q5': 'Können Rechnungen und Verträge gedruckt werden?', 'faq.a5': 'Ja. Wohnverträge und Quittungen lassen sich im Panel als PDF herunterladen.',
  'cta.title': 'Heute starten, morgen ruhig arbeiten.', 'cta.subtitle': '7 Tage kostenlos. Keine Karte, keine Bindung.', 'cta.button': 'Kostenloses Konto erstellen',
  'footer.tagline': 'Ein ruhiges, lesbares Verwaltungspanel für Wohnheime und Apartments.', 'footer.product': 'Produkt', 'footer.legal': 'Rechtliches', 'footer.contact': 'Kontakt',
  'footer.rights': 'Alle Rechte vorbehalten.', 'footer.cookies': 'Cookie-Einstellungen', 'footer.kvkk': 'Datenschutzhinweis', 'footer.privacy': 'Datenschutzerklärung', 'footer.terms': 'Nutzungsbedingungen', 'footer.cookiePolicy': 'Cookie-Richtlinie',
  'auth.loginTitle': 'Willkommen zurück', 'auth.loginSubtitle': 'Melden Sie sich in Ihrem Betriebspanel an.', 'auth.identifier': 'Benutzername oder E-Mail', 'auth.password': 'Passwort',
  'auth.loginBtn': 'Anmelden', 'auth.noAccount': 'Noch kein Konto?', 'auth.register': 'Kostenlos testen', 'auth.show': 'Zeigen', 'auth.hide': 'Verbergen',
  'auth.story': 'Machen Sie Ihren Betrieb digital', 'auth.storyDesc': 'Sehen Sie Belegung, Zahlungen und Ein-/Ausgänge auf einem Bildschirm. Ihre Daten bleiben für Ihren Betrieb isoliert.', 'auth.security': 'Ihre Daten werden in einem isolierten Bereich für Ihren Betrieb gespeichert.',
  'register.title': '7 Tage kostenlos testen', 'register.subtitle': 'Keine Karte nötig. Konto erstellen, Panel ist am selben Tag bereit.', 'register.business': 'Betriebsname', 'register.username': 'Benutzername', 'register.email': 'E-Mail', 'register.phone': 'Telefon', 'register.city': 'Stadt', 'register.password': 'Passwort', 'register.kvkk': 'Ich habe den Datenschutzhinweis gelesen und akzeptiere ihn.', 'register.submit': 'Konto erstellen', 'register.haveAccount': 'Sie haben bereits ein Konto?', 'register.login': 'Anmelden',
  'auth.googleBtn': 'Mit Google fortfahren', 'auth.or': 'oder', 'auth.googleKvkk': 'Wenn Sie mit Google fortfahren, willigen Sie ein, dass Name, E-Mail und Profildaten zur Kontoerstellung gemäß Datenschutzhinweis verarbeitet werden.',
  'auth.oauth.disabled': 'Die Anmeldung mit Google ist derzeit nicht verfügbar.', 'auth.oauth.denied': 'Die Anmeldung mit Google wurde abgebrochen.', 'auth.oauth.state': 'Die Google-Anmeldesitzung konnte nicht bestätigt werden. Bitte versuchen Sie es erneut.', 'auth.oauth.token': 'Anmeldung mit Google nicht möglich. Bitte versuchen Sie es erneut.', 'auth.oauth.email': 'Die E-Mail-Adresse Ihres Google-Kontos ist nicht bestätigt.', 'auth.oauth.inactive': 'Anmeldung mit Google nicht möglich: Das Konto ist möglicherweise inaktiv.', 'auth.oauth.signup': 'Kontoerstellung mit Google nicht möglich. Bitte versuchen Sie es erneut.', 'auth.oauth.generic': 'Anmeldung mit Google nicht möglich. Bitte versuchen Sie es erneut.',
  'cookie.text': 'Wir nutzen notwendige Cookies für Sitzung und Sicherheit. Mit Ihrer Zustimmung können auch Analyse-Cookies die Erfahrung verbessern.', 'cookie.accept': 'Alle akzeptieren', 'cookie.essential': 'Nur notwendige', 'cookie.settings': 'Cookie-Einstellungen',
  'legal.back': 'Zur Startseite', 'legal.binding': 'Die verbindliche Fassung der Rechtstexte ist Türkisch.', 'legal.kvkk': 'Datenschutzhinweis', 'legal.cookie': 'Cookie-Richtlinie', 'legal.privacy': 'Datenschutzerklärung', 'legal.terms': 'Nutzungsbedingungen',
  'common.loading': 'Wird geladen…', 'common.error': 'Etwas ist schiefgelaufen.', 'common.backHome': 'Startseite',
};

const ar: Dict = {
  'nav.features': 'الميزات', 'nav.modules': 'الوحدات', 'nav.pricing': 'الباقات', 'nav.faq': 'الأسئلة', 'nav.contact': 'اتصل بنا',
  'nav.login': 'تسجيل الدخول', 'nav.trial': 'ابدأ مجانًا', 'nav.super': 'المشرف العام',
  'hero.badge': 'لوحة واحدة لإدارة السكن والمدن الجامعية',
  'hero.title1': 'اترك الجداول جانبًا،', 'hero.title2': 'وأدر منشأتك من شاشة واحدة.',
  'hero.subtitle': 'إشغال الغرف والأسرّة، الأقساط، سجلات الدخول والخروج، طلبات الصيانة والتقارير. مساحة عمل هادئة وواضحة بدل الجداول المبعثرة.',
  'hero.cta1': 'ابدأ 7 أيام مجانًا', 'hero.cta2': 'كيف يعمل؟',
  'hero.stat1': 'أسرّة مُدارة', 'hero.stat1v': '+12,000', 'hero.stat2': 'مدة الإعداد', 'hero.stat2v': '10 دقائق', 'hero.stat3': 'أمان البيانات', 'hero.stat3v': 'متوافق مع KVKK',
  'preview.title': 'خريطة الإشغال', 'preview.occupancy': 'مشغول', 'preview.empty': 'متاح', 'preview.reserved': 'محجوز',
  'preview.payments': 'ملخص الأقساط', 'preview.collected': 'المُحصّل', 'preview.pending': 'المعلّق', 'preview.overdue': 'المتأخر',
  'modules.title': 'كل الوحدات التي تحتاجها منشأتك', 'modules.subtitle': 'اجمع عملك اليومي في مسار واحد دون تعلم نظام جديد.',
  'm1.title': 'خريطة الغرف والطوابق والأسرّة', 'm1.desc': 'شاهد الإشغال حسب المبنى والطابق وعيّن سريرًا متاحًا بنقرة واحدة.',
  'm2.title': 'التسجيل والعقد الرقمي', 'm2.desc': 'احفظ بيانات الهوية وولي الأمر والطوارئ وأنشئ عقد السكن بصيغة PDF.',
  'm3.title': 'متابعة الأقساط والتحصيل', 'm3.desc': 'قسّم رسوم السكن إلى أقساط وتابع المدفوع والمتأخر وأصدر الإيصالات.',
  'm4.title': 'تذكير عبر واتساب والرسائل', 'm4.desc': 'أرسل رسالة جاهزة للطالب أو ولي الأمر للأقساط القادمة بنقرة واحدة.',
  'm5.title': 'الأعطال والصيانة والأصول', 'm5.desc': 'أدر أعطال الغرف وطلبات الصيانة والأصول المسلّمة في مكان واحد.',
  'm6.title': 'الدخول والخروج والإجازات', 'm6.desc': 'سجّل إجازات نهاية الأسبوع وأوقات الدخول والخروج والتأخير من شاشة الأمن.',
  'm7.title': 'الصندوق والإيرادات والتقارير', 'm7.desc': 'شاهد التحصيل الشهري والمصروفات وصافي الربح ونسبة الإشغال كرسوم بيانية وصدّرها إلى Excel.',
  'm8.title': 'الموظفون والصلاحيات', 'm8.desc': 'حدّد وصولًا حسب الدور للمدير والمحاسبة والاستقبال والفنيين.',
  'board.badge': 'لوحة مباشرة للسكان', 'board.title': 'الإعلانات وقائمة الطعام الأسبوعية في شاشة واحدة دون تسجيل دخول', 'board.subtitle': 'لوحة المنشأة هي أسهل طريقة لمشاركة الإعلانات الحالية وقائمة الطعام الأسبوعية مع السكان. أرسل الرابط أو ضعه على شاشة عرض وحدّثه في أي وقت.', 'board.f1': 'الإعلانات المنشورة', 'board.f1d': 'تظهر إعلاناتك على اللوحة فورًا؛ حرّرها أو أخفِها بنقرة.', 'board.f2': 'قائمة الطعام الأسبوعية', 'board.f2d': 'حرّر القائمة من اللوحة؛ تتحدّث اللوحة فورًا ليرى السكان أحدث نسخة.', 'board.f3': 'قابلة للمشاركة دون تسجيل', 'board.f3d': 'رابط خاص برمز المنشأة يتيح للسكان رؤية اللوحة والقائمة دون تسجيل دخول.', 'board.cta': 'شاهد لوحة نموذجية', 'board.previewTitle': 'لوحة المنشأة', 'board.previewAnn': 'الإعلانات', 'board.previewMenu': 'قائمة الطعام الأسبوعية', 'board.sampleAnn': 'بخصوص انقطاع الماء', 'board.sampleAnnBody': 'سينقطع الماء عن المبنى A غدًا من 10:00 إلى 12:00.',
  'pricing.title': 'باقة تناسب حجم منشأتك', 'pricing.subtitle': 'جرّب 7 أيام مجانًا. وإن ناسبتك، نختار معًا الباقة المناسبة.',
  'pricing.popular': 'الأكثر اختيارًا', 'pricing.trial': 'تجربة', 'pricing.monthly': 'شهري', 'pricing.quarterly': '3 أشهر', 'pricing.semiannual': '6 أشهر', 'pricing.yearly': 'سنوي',
  'pricing.days': 'يوم', 'pricing.beds': 'سرير', 'pricing.branches': 'فرع', 'pricing.unlimited': 'غير محدود',
  'pricing.trialBtn': 'ابدأ مجانًا', 'pricing.contactBtn': 'اسأل عبر واتساب', 'pricing.note': 'تواصل معنا عبر واتساب لمعرفة الأسعار وخطط الدفع.',
  'about.title': 'من نحن', 'contact.title': 'اتصل بنا', 'contact.hours': 'ساعات العمل', 'contact.address': 'العنوان', 'contact.email': 'البريد الإلكتروني', 'contact.phone': 'الهاتف', 'contact.whatsapp': 'واتساب',
  'faq.title': 'الأسئلة الشائعة',
  'faq.q1': 'كم يستغرق الإعداد؟', 'faq.a1': 'اللوحة جاهزة بعد التسجيل. أضف غرفك ومبانيك وابدأ في اليوم نفسه.',
  'faq.q2': 'هل تطلب بيانات البطاقة للتجربة؟', 'faq.a2': 'لا. تجربة 7 أيام لا تحتاج بطاقة. وإن رغبت بالمتابعة تواصل معنا فقط.',
  'faq.q3': 'أين تُحفظ بياناتي؟', 'faq.a3': 'تُحفظ البيانات على خادمنا الخاص في مساحة معزولة لمنشأتك. كل منشأة ترى سجلاتها فقط.',
  'faq.q4': 'هل يمكن نقل سجلاتنا الحالية؟', 'faq.a4': 'أرسل لنا قوائم Excel وسنستورد سجلات الطلاب والغرف معًا أثناء الإعداد.',
  'faq.q5': 'هل يمكن طباعة الفواتير والعقود؟', 'faq.a5': 'نعم. يمكن تنزيل عقود السكن وإيصالات التحصيل بصيغة PDF من اللوحة.',
  'cta.title': 'ابدأ اليوم واعمل بهدوء غدًا.', 'cta.subtitle': '7 أيام مجانًا. بلا بطاقة وبلا التزام.', 'cta.button': 'أنشئ حسابًا مجانيًا',
  'footer.tagline': 'لوحة إدارة هادئة وواضحة للسكن والمدن الجامعية.', 'footer.product': 'المنتج', 'footer.legal': 'قانوني', 'footer.contact': 'اتصل بنا',
  'footer.rights': 'جميع الحقوق محفوظة.', 'footer.cookies': 'إعدادات ملفات تعريف الارتباط', 'footer.kvkk': 'إشعار حماية البيانات', 'footer.privacy': 'سياسة الخصوصية', 'footer.terms': 'شروط الاستخدام', 'footer.cookiePolicy': 'سياسة ملفات تعريف الارتباط',
  'auth.loginTitle': 'أهلًا بعودتك', 'auth.loginSubtitle': 'سجّل الدخول إلى لوحة منشأتك.', 'auth.identifier': 'اسم المستخدم أو البريد', 'auth.password': 'كلمة المرور',
  'auth.loginBtn': 'تسجيل الدخول', 'auth.noAccount': 'ليس لديك حساب؟', 'auth.register': 'جرّب مجانًا', 'auth.show': 'إظهار', 'auth.hide': 'إخفاء',
  'auth.story': 'حوّل منشأتك إلى رقمية', 'auth.storyDesc': 'شاهد الإشغال والتحصيل وسجلات الدخول والخروج في شاشة واحدة. تبقى بياناتك معزولة لمنشأتك.', 'auth.security': 'تُحفظ بياناتك في مساحة معزولة مخصصة لمنشأتك.',
  'register.title': 'جرّب 7 أيام مجانًا', 'register.subtitle': 'بلا بطاقة. أنشئ حسابك واللوحة جاهزة في اليوم نفسه.', 'register.business': 'اسم المنشأة', 'register.username': 'اسم المستخدم', 'register.email': 'البريد الإلكتروني', 'register.phone': 'الهاتف', 'register.city': 'المدينة', 'register.password': 'كلمة المرور', 'register.kvkk': 'قرأت إشعار حماية البيانات وأوافق عليه.', 'register.submit': 'إنشاء الحساب', 'register.haveAccount': 'لديك حساب بالفعل؟', 'register.login': 'تسجيل الدخول',
  'auth.googleBtn': 'المتابعة باستخدام Google', 'auth.or': 'أو', 'auth.googleKvkk': 'بالمتابعة باستخدام Google، فإنك توافق على معالجة اسمك وبريدك الإلكتروني ومعلومات ملفك الشخصي لإنشاء الحساب وفقًا لإشعار حماية البيانات.',
  'auth.oauth.disabled': 'تسجيل الدخول باستخدام Google غير متاح حاليًا.', 'auth.oauth.denied': 'تم إلغاء تسجيل الدخول باستخدام Google.', 'auth.oauth.state': 'تعذّر التحقق من جلسة تسجيل الدخول عبر Google. يرجى المحاولة مجددًا.', 'auth.oauth.token': 'تعذّر تسجيل الدخول باستخدام Google. يرجى المحاولة مجددًا.', 'auth.oauth.email': 'البريد الإلكتروني لحساب Google غير مُتحقق منه.', 'auth.oauth.inactive': 'تعذّر تسجيل الدخول باستخدام Google: قد يكون الحساب غير نشط.', 'auth.oauth.signup': 'تعذّر إنشاء الحساب باستخدام Google. يرجى المحاولة مجددًا.', 'auth.oauth.generic': 'تعذّر تسجيل الدخول باستخدام Google. يرجى المحاولة مجددًا.',
  'cookie.text': 'نستخدم ملفات تعريف ارتباط أساسية للجلسة والأمان. وبموافقتك قد نستخدم ملفات تحليلية لتحسين التجربة.', 'cookie.accept': 'قبول الكل', 'cookie.essential': 'الأساسية فقط', 'cookie.settings': 'إعدادات الارتباط',
  'legal.back': 'العودة للرئيسية', 'legal.binding': 'النسخة الملزمة من النصوص القانونية هي التركية.', 'legal.kvkk': 'إشعار حماية البيانات', 'legal.cookie': 'سياسة الارتباط', 'legal.privacy': 'سياسة الخصوصية', 'legal.terms': 'شروط الاستخدام',
  'common.loading': 'جارٍ التحميل…', 'common.error': 'حدث خطأ ما.', 'common.backHome': 'الرئيسية',
};

const ru: Dict = {
  'nav.features': 'Возможности', 'nav.modules': 'Модули', 'nav.pricing': 'Тарифы', 'nav.faq': 'Вопросы', 'nav.contact': 'Контакты',
  'nav.login': 'Войти', 'nav.trial': 'Попробовать бесплатно', 'nav.super': 'Супер-админ',
  'hero.badge': 'Одна панель для общежитий и апартаментов',
  'hero.title1': 'Уберите таблицы.', 'hero.title2': 'Управляйте объектом с одного экрана.',
  'hero.subtitle': 'Заполняемость мест, рассрочки, журнал входов и выходов, заявки на ремонт и отчёты. Спокойное и понятное рабочее пространство вместо разрозненных таблиц.',
  'hero.cta1': 'Начать 7 дней бесплатно', 'hero.cta2': 'Как это работает',
  'hero.stat1': 'Управляемых мест', 'hero.stat1v': '12 000+', 'hero.stat2': 'Настройка', 'hero.stat2v': '10 мин', 'hero.stat3': 'Безопасность данных', 'hero.stat3v': 'Соответствие KVKK',
  'preview.title': 'Карта занятости', 'preview.occupancy': 'Занято', 'preview.empty': 'Свободно', 'preview.reserved': 'Забронировано',
  'preview.payments': 'Сводка рассрочек', 'preview.collected': 'Собрано', 'preview.pending': 'Ожидает', 'preview.overdue': 'Просрочено',
  'modules.title': 'Все модули, которые нужны вашему объекту', 'modules.subtitle': 'Соберите ежедневную работу в один поток, не изучая новую систему.',
  'm1.title': 'Карта комнат, этажей и мест', 'm1.desc': 'Смотрите занятость по корпусам и этажам и назначайте свободное место одним кликом.',
  'm2.title': 'Регистрация и цифровой договор', 'm2.desc': 'Храните данные удостоверения, опекуна и экстренных контактов; создавайте договор проживания в PDF.',
  'm3.title': 'Рассрочки и сбор платежей', 'm3.desc': 'Разделите оплату проживания на части, отслеживайте оплаченное и просроченное, выдавайте квитанции.',
  'm4.title': 'Напоминания в WhatsApp и SMS', 'm4.desc': 'Отправляйте готовое сообщение студенту или опекуну о ближайшем платеже одним кликом.',
  'm5.title': 'Неисправности, ремонт и имущество', 'm5.desc': 'Управляйте неисправностями комнат, заявками на ремонт и закреплённым имуществом в одном месте.',
  'm6.title': 'Вход, выход и отпуска', 'm6.desc': 'Фиксируйте отпуска на выходные, время входа и выхода и опоздания на экране охраны.',
  'm7.title': 'Касса, доходы и отчёты', 'm7.desc': 'Смотрите сборы, расходы, чистую прибыль и занятость в виде графиков и экспортируйте в Excel.',
  'm8.title': 'Сотрудники и права', 'm8.desc': 'Настройте доступ по ролям для руководителя, бухгалтерии, ресепшена и техслужбы.',
  'board.badge': 'Живая панель для жильцов', 'board.title': 'Объявления и меню на неделю на одном экране, без входа', 'board.subtitle': 'Панель объекта — самый простой способ делиться объявлениями и меню на неделю с жильцами. Отправьте ссылку, выведите на экран и обновляйте в любой момент.', 'board.f1': 'Опубликованные объявления', 'board.f1d': 'Ваши объявления появляются на панели сразу; редактируйте или скрывайте в один клик.', 'board.f2': 'Меню на неделю', 'board.f2d': 'Меняйте меню из панели; табло обновляется мгновенно, жильцы видят актуальное.', 'board.f3': 'Делитесь без входа', 'board.f3d': 'Ссылка с кодом объекта открывает панель и меню без входа в систему.', 'board.cta': 'Посмотреть пример', 'board.previewTitle': 'Панель объекта', 'board.previewAnn': 'Объявления', 'board.previewMenu': 'Меню на неделю', 'board.sampleAnn': 'Об отключении воды', 'board.sampleAnnBody': 'В корпусе A завтра с 10:00 до 12:00 не будет воды.',
  'pricing.title': 'Тариф под размер вашего объекта', 'pricing.subtitle': 'Попробуйте 7 дней бесплатно. Если подойдёт, выберем тариф вместе.',
  'pricing.popular': 'Выбирают чаще всего', 'pricing.trial': 'Пробный', 'pricing.monthly': 'Месяц', 'pricing.quarterly': '3 месяца', 'pricing.semiannual': '6 месяцев', 'pricing.yearly': 'Год',
  'pricing.days': 'дней', 'pricing.beds': 'мест', 'pricing.branches': 'филиалов', 'pricing.unlimited': 'Без ограничений',
  'pricing.trialBtn': 'Начать бесплатно', 'pricing.contactBtn': 'Спросить в WhatsApp', 'pricing.note': 'Напишите нам в WhatsApp, чтобы узнать цены и условия оплаты.',
  'about.title': 'О нас', 'contact.title': 'Контакты', 'contact.hours': 'Часы работы', 'contact.address': 'Адрес', 'contact.email': 'Эл. почта', 'contact.phone': 'Телефон', 'contact.whatsapp': 'WhatsApp',
  'faq.title': 'Частые вопросы',
  'faq.q1': 'Сколько занимает настройка?', 'faq.a1': 'Панель готова после регистрации. Добавьте комнаты и корпуса и начните в тот же день.',
  'faq.q2': 'Нужны ли данные карты для пробного периода?', 'faq.a2': 'Нет. Для 7-дневного пробного периода карта не нужна. Если подойдёт, просто свяжитесь с нами.',
  'faq.q3': 'Где хранятся мои данные?', 'faq.a3': 'Данные хранятся на нашем сервере в изолированном пространстве вашего объекта. Каждый объект видит только свои записи.',
  'faq.q4': 'Можно ли перенести текущие записи?', 'faq.a4': 'Пришлите списки Excel; при настройке мы вместе импортируем данные студентов и комнат.',
  'faq.q5': 'Можно ли печатать счета и договоры?', 'faq.a5': 'Да. Договоры проживания и квитанции можно скачать в PDF из панели.',
  'cta.title': 'Начните сегодня, работайте спокойно завтра.', 'cta.subtitle': '7 дней бесплатно. Без карты и обязательств.', 'cta.button': 'Создать бесплатный аккаунт',
  'footer.tagline': 'Спокойная и понятная панель управления для общежитий и апартаментов.', 'footer.product': 'Продукт', 'footer.legal': 'Правовая информация', 'footer.contact': 'Контакты',
  'footer.rights': 'Все права защищены.', 'footer.cookies': 'Настройки cookie', 'footer.kvkk': 'Уведомление о защите данных', 'footer.privacy': 'Политика конфиденциальности', 'footer.terms': 'Условия использования', 'footer.cookiePolicy': 'Политика cookie',
  'auth.loginTitle': 'С возвращением', 'auth.loginSubtitle': 'Войдите в панель вашего объекта.', 'auth.identifier': 'Имя пользователя или e-mail', 'auth.password': 'Пароль',
  'auth.loginBtn': 'Войти', 'auth.noAccount': 'Нет аккаунта?', 'auth.register': 'Попробовать бесплатно', 'auth.show': 'Показать', 'auth.hide': 'Скрыть',
  'auth.story': 'Переведите объект в цифровой формат', 'auth.storyDesc': 'Смотрите занятость, платежи и журнал входов на одном экране. Данные изолированы для вашего объекта.', 'auth.security': 'Ваши данные хранятся в изолированном пространстве вашего объекта.',
  'register.title': 'Попробуйте 7 дней бесплатно', 'register.subtitle': 'Без карты. Создайте аккаунт, панель готова в тот же день.', 'register.business': 'Название объекта', 'register.username': 'Имя пользователя', 'register.email': 'Эл. почта', 'register.phone': 'Телефон', 'register.city': 'Город', 'register.password': 'Пароль', 'register.kvkk': 'Я прочитал и принимаю Уведомление о защите данных.', 'register.submit': 'Создать аккаунт', 'register.haveAccount': 'Уже есть аккаунт?', 'register.login': 'Войти',
  'auth.googleBtn': 'Продолжить с Google', 'auth.or': 'или', 'auth.googleKvkk': 'Продолжая через Google, вы соглашаетесь на обработку имени, e-mail и данных профиля для создания аккаунта согласно Уведомлению о защите данных.',
  'auth.oauth.disabled': 'Вход через Google сейчас недоступен.', 'auth.oauth.denied': 'Вход через Google отменён.', 'auth.oauth.state': 'Не удалось проверить сеанс входа через Google. Попробуйте ещё раз.', 'auth.oauth.token': 'Не удалось войти через Google. Попробуйте ещё раз.', 'auth.oauth.email': 'E-mail вашего аккаунта Google не подтверждён.', 'auth.oauth.inactive': 'Не удалось войти через Google: аккаунт может быть неактивен.', 'auth.oauth.signup': 'Не удалось создать аккаунт через Google. Попробуйте ещё раз.', 'auth.oauth.generic': 'Не удалось войти через Google. Попробуйте ещё раз.',
  'cookie.text': 'Мы используем обязательные cookie для сессии и безопасности. С вашего согласия можем использовать аналитические cookie для улучшения опыта.', 'cookie.accept': 'Принять все', 'cookie.essential': 'Только обязательные', 'cookie.settings': 'Настройки cookie',
  'legal.back': 'На главную', 'legal.binding': 'Юридически обязательная версия текста — на турецком языке.', 'legal.kvkk': 'Уведомление о защите данных', 'legal.cookie': 'Политика cookie', 'legal.privacy': 'Политика конфиденциальности', 'legal.terms': 'Условия использования',
  'common.loading': 'Загрузка…', 'common.error': 'Что-то пошло не так.', 'common.backHome': 'Главная',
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
