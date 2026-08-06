import { Student, Room, StudentLog, MealMenu, MealLog, Payment, Issue, Expense } from './types';

export const initialStudents: Student[] = [
  {
    id: 's1',
    tcNo: '12345678901',
    name: 'Ahmet',
    surname: 'Yılmaz',
    phone: '0532 111 2233',
    email: 'ahmet.yilmaz@yurt.edu.tr',
    roomNumber: '101',
    guardianName: 'Mehmet Yılmaz',
    guardianPhone: '0532 111 2234',
    balance: 0,
    status: 'Aktif'
  },
  {
    id: 's2',
    tcNo: '98765432109',
    name: 'Burak',
    surname: 'Şahin',
    phone: '0544 222 3344',
    email: 'burak.sahin@yurt.edu.tr',
    roomNumber: '101',
    guardianName: 'Ali Şahin',
    guardianPhone: '0544 222 3345',
    balance: 1250,
    status: 'Aktif'
  },
  {
    id: 's3',
    tcNo: '45612378923',
    name: 'Can',
    surname: 'Öztürk',
    phone: '0555 333 4455',
    email: 'can.ozturk@yurt.edu.tr',
    roomNumber: '102',
    guardianName: 'Fatma Öztürk',
    guardianPhone: '0555 333 4456',
    balance: -2500, // Negative means they owe money
    status: 'Aktif'
  },
  {
    id: 's4',
    tcNo: '78945612387',
    name: 'Emre',
    surname: 'Kılıç',
    phone: '0533 444 5566',
    email: 'emre.kilic@yurt.edu.tr',
    roomNumber: '204',
    guardianName: 'Hüseyin Kılıç',
    guardianPhone: '0533 444 5567',
    balance: 0,
    status: 'Aktif'
  },
  {
    id: 's5',
    tcNo: '32165498754',
    name: 'Mert',
    surname: 'Demir',
    phone: '0542 555 6677',
    email: 'mert.demir@yurt.edu.tr',
    roomNumber: '302',
    guardianName: 'Ayşe Demir',
    guardianPhone: '0542 555 6678',
    balance: -1500,
    status: 'Aktif'
  }
];

export const initialRooms: Room[] = [
  { id: 'r1', roomNumber: '101', capacity: 4, currentCount: 2, block: 'A', floor: 1, price: 4500, priceType: 'Aylık', status: 'Mevcut' },
  { id: 'r2', roomNumber: '102', capacity: 4, currentCount: 1, block: 'A', floor: 1, price: 150, priceType: 'Günlük', status: 'Mevcut' },
  { id: 'r3', roomNumber: '103', capacity: 2, currentCount: 0, block: 'A', floor: 1, price: 24000, priceType: '6 Aylık', status: 'Bakımda' },
  { id: 'r4', roomNumber: '201', capacity: 2, currentCount: 0, block: 'A', floor: 2, price: 6000, priceType: 'Aylık', status: 'Mevcut' },
  { id: 'r5', roomNumber: '204', capacity: 3, currentCount: 1, block: 'A', floor: 2, price: 27000, priceType: '6 Aylık', status: 'Mevcut' },
  { id: 'r6', roomNumber: '301', capacity: 1, currentCount: 1, block: 'B', floor: 3, price: 8000, priceType: 'Aylık', status: 'Dolu' },
  { id: 'r7', roomNumber: '302', capacity: 2, currentCount: 1, block: 'B', floor: 3, price: 200, priceType: 'Günlük', status: 'Mevcut' }
];

export const initialStudentLogs: StudentLog[] = [
  { id: 'l1', studentId: 's1', studentName: 'Ahmet Yılmaz', timestamp: '2026-07-14 07:45', type: 'giriş', notes: 'Normal Giriş' },
  { id: 'l2', studentId: 's2', studentName: 'Burak Şahin', timestamp: '2026-07-14 07:30', type: 'giriş' },
  { id: 'l3', studentId: 's3', studentName: 'Can Öztürk', timestamp: '2026-07-13 22:15', type: 'giriş', notes: 'İzinli Geç Giriş' },
  { id: 'l4', studentId: 's4', studentName: 'Emre Kılıç', timestamp: '2026-07-14 08:05', type: 'giriş' },
  { id: 'l5', studentId: 's5', studentName: 'Mert Demir', timestamp: '2026-07-13 18:30', type: 'çıkış', notes: 'Haftasonu İzni' }
];

export const initialMealMenu: MealMenu[] = [
  { id: 'm1', date: 'Pazartesi', dayName: 'Pazartesi', soup: 'Mercimek Çorbası', mainCourse: 'İzmir Köfte', sideDish: 'Pirinç Pilavı', dessertOrFruit: 'Kemalpaşa Tatlısı', active: true },
  { id: 'm2', date: 'Salı', dayName: 'Salı', soup: 'Ezogelin Çorbası', mainCourse: 'Tavuk Sote', sideDish: 'Bulgur Pilavı', dessertOrFruit: 'Mevsim Meyvesi', active: true },
  { id: 'm3', date: 'Çarşamba', dayName: 'Çarşamba', soup: 'Yayla Çorbası', mainCourse: 'Kuru Fasulye', sideDish: 'Pirinç Pilavı', dessertOrFruit: 'Cacık', active: true },
  { id: 'm4', date: 'Perşembe', dayName: 'Perşembe', soup: 'Domates Çorbası', mainCourse: 'Fırın Makarna', sideDish: 'Mevsim Salata', dessertOrFruit: 'Sütlaç', active: true },
  { id: 'm5', date: 'Cuma', dayName: 'Cuma', soup: 'Tarhana Çorbası', mainCourse: 'Tas Kebabı', sideDish: 'Arpa Şehriye Pilavı', dessertOrFruit: 'Revani', active: true },
  { id: 'm6', date: 'Cumartesi', dayName: 'Cumartesi', soup: 'Şehriye Çorbası', mainCourse: 'Tavuk Şinitzel', sideDish: 'Patates Püresi', dessertOrFruit: 'Puding', active: true },
  { id: 'm7', date: 'Pazar', dayName: 'Pazar', soup: 'Brokoli Çorbası', mainCourse: 'Sebzeli Güveç', sideDish: 'Bulgur Pilavı', dessertOrFruit: 'Mevsim Meyvesi', active: true }
];

export const initialMealLogs: MealLog[] = [
  { id: 'ml1', studentId: 's1', studentName: 'Ahmet Yılmaz', timestamp: '2026-07-14 08:10', mealType: 'Sabah' },
  { id: 'ml2', studentId: 's2', studentName: 'Burak Şahin', timestamp: '2026-07-14 08:12', mealType: 'Sabah' },
  { id: 'ml3', studentId: 's4', studentName: 'Emre Kılıç', timestamp: '2026-07-14 08:15', mealType: 'Sabah' },
  { id: 'ml4', studentId: 's3', studentName: 'Can Öztürk', timestamp: '2026-07-13 19:30', mealType: 'Akşam' },
  { id: 'ml5', studentId: 's5', studentName: 'Mert Demir', timestamp: '2026-07-13 13:10', mealType: 'Öğle' }
];

export const initialPayments: Payment[] = [
  { id: 'p1', studentId: 's1', studentName: 'Ahmet Yılmaz', amount: 4500, date: '2026-07-01', status: 'Ödendi', month: 'Temmuz 2026' },
  { id: 'p2', studentId: 's2', studentName: 'Burak Şahin', amount: 4500, date: '2026-07-03', status: 'Ödendi', month: 'Temmuz 2026' },
  { id: 'p3', studentId: 's3', studentName: 'Can Öztürk', amount: 4500, date: '', status: 'Bekliyor', month: 'Temmuz 2026' },
  { id: 'p4', studentId: 's4', studentName: 'Emre Kılıç', amount: 5000, date: '2026-07-05', status: 'Ödendi', month: 'Temmuz 2026' },
  { id: 'p5', studentId: 's5', studentName: 'Mert Demir', amount: 6000, date: '2026-06-05', status: 'Gecikti', month: 'Haziran 2026' }
];

export const initialIssues: Issue[] = [
  {
    id: 'i1',
    studentId: 's1',
    studentName: 'Ahmet Yılmaz',
    roomNumber: '101',
    title: 'Banyo Musluğu Sızdırıyor',
    description: 'Banyodaki sıcak su musluğu kapatılsa dahi altından sürekli su sızdırıyor. Contasının değişmesi gerekiyor olabilir.',
    category: 'Tesisat',
    status: 'Yeni',
    date: '2026-07-13'
  },
  {
    id: 'i2',
    studentId: 's3',
    studentName: 'Can Öztürk',
    roomNumber: '102',
    title: 'İnternet Hızı Çok Düşük',
    description: 'Özellikle akşam saatlerinde internete bağlanmak imkansız hale geliyor. Sürekli kopmalar yaşanıyor.',
    category: 'İnternet',
    status: 'İşlemde',
    date: '2026-07-12'
  },
  {
    id: 'i3',
    studentId: 's4',
    studentName: 'Emre Kılıç',
    roomNumber: '204',
    title: 'Priz Çalışmıyor',
    description: 'Çalışma masasının yanındaki çiftli prizden elektrik gelmiyor. Şarj aletimi takamıyorum.',
    category: 'Elektrik',
    status: 'Çözüldü',
    date: '2026-07-10',
    comment: 'Priz sökülerek gevşeyen kablo bağlantısı sıkıştırıldı ve sigortası yenilendi.'
  }
];

export const initialExpenses: Expense[] = [
  { id: 'ex1', category: 'Elektrik', title: 'A Blok Temmuz Elektrik Faturası', amount: 3450, date: '2026-07-10', notes: 'Enerjisa otomatik ödemeli' },
  { id: 'ex2', category: 'Su', title: 'Temmuz Su Gideri', amount: 1280, date: '2026-07-12', notes: 'ASKİ faturası' },
  { id: 'ex3', category: 'Doğalgaz', title: 'Haziran Doğalgaz Faturası', amount: 4890, date: '2026-07-05', notes: 'Başkentgaz gecikmeli fatura' },
  { id: 'ex4', category: 'Diğer', title: 'Yemekhane Mutfak Malzemeleri', amount: 5600, date: '2026-07-08', notes: 'Toptan bakliyat ve yağ alımı' },
  { id: 'ex5', category: 'Personel', title: 'Personel Maaş Ödemeleri', amount: 24000, date: '2026-07-01', notes: 'Temmuz başı avans ve maaşlar' }
];
