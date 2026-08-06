import React, { useState } from 'react';
import { 
  BedDouble, 
  Plus, 
  Trash2, 
  Wrench, 
  CheckCircle, 
  UserMinus, 
  Filter, 
  Building, 
  X, 
  Users,
  ShieldAlert,
  Download,
  Pencil
} from 'lucide-react';
import { Room, Student } from '../types';

interface RoomsProps {
  rooms: Room[];
  students: Student[];
  onAddRoom: (room: Omit<Room, 'id' | 'currentCount'>) => void;
  onUpdateRoomStatus: (id: string, status: 'Mevcut' | 'Dolu' | 'Bakımda') => void;
  onUpdateRoom?: (room: Room) => void;
  onDeleteRoom: (id: string) => void;
}

export default function Rooms({ 
  rooms, 
  students, 
  onAddRoom, 
  onUpdateRoomStatus, 
  onUpdateRoom,
  onDeleteRoom 
}: RoomsProps) {
  const [selectedBlock, setSelectedBlock] = useState<string>('Tümü');
  const [showAddRoomModal, setShowAddRoomModal] = useState(false);
  const [roomToDeleteId, setRoomToDeleteId] = useState<string | null>(null);
  const [roomToDeleteNumber, setRoomToDeleteNumber] = useState<string>('');
  const [roomAlertMessage, setRoomAlertMessage] = useState<string | null>(null);

  // New Room Form States
  const [roomNumber, setRoomNumber] = useState('');
  const [capacity, setCapacity] = useState('4');
  const [block, setBlock] = useState('A');
  const [floor, setFloor] = useState('1');
  const [price, setPrice] = useState('4500');
  const [priceType, setPriceType] = useState<'Günlük' | 'Aylık' | '6 Aylık'>('Aylık');
  const [status, setStatus] = useState<'Mevcut' | 'Dolu' | 'Bakımda'>('Mevcut');

  // Edit Room Form States
  const [showEditRoomModal, setShowEditRoomModal] = useState(false);
  const [editingRoom, setEditingRoom] = useState<Room | null>(null);
  const [editRoomNumber, setEditRoomNumber] = useState('');
  const [editCapacity, setEditCapacity] = useState('4');
  const [editBlock, setEditBlock] = useState('A');
  const [editFloor, setEditFloor] = useState('1');
  const [editPrice, setEditPrice] = useState('4500');
  const [editPriceType, setEditPriceType] = useState<'Günlük' | 'Aylık' | '6 Aylık'>('Aylık');
  const [editStatus, setEditStatus] = useState<'Mevcut' | 'Dolu' | 'Bakımda'>('Mevcut');

  const uniqueBlocks = Array.from(new Set(rooms.map(room => room.block))).sort();

  // Filtered rooms
  const filteredRooms = rooms.filter(room => {
    if (selectedBlock === 'Tümü') return true;
    return room.block === selectedBlock;
  }).sort((a, b) => a.roomNumber.localeCompare(b.roomNumber));

  const handleAddRoomSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onAddRoom({
      roomNumber,
      capacity: parseInt(capacity) || 4,
      block,
      floor: parseInt(floor) || 1,
      price: parseFloat(price) || 4500,
      priceType,
      status
    });

    // Reset Form
    setRoomNumber('');
    setCapacity('4');
    setBlock('A');
    setFloor('1');
    setPrice('4500');
    setPriceType('Aylık');
    setStatus('Mevcut');
    setShowAddRoomModal(false);
  };

  const handleOpenEditModal = (room: Room) => {
    setEditingRoom(room);
    setEditRoomNumber(room.roomNumber);
    setEditCapacity(room.capacity.toString());
    setEditBlock(room.block);
    setEditFloor(room.floor.toString());
    setEditPrice(room.price.toString());
    setEditPriceType(room.priceType || 'Aylık');
    setEditStatus(room.status);
    setShowEditRoomModal(true);
  };

  const handleEditRoomSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingRoom || !onUpdateRoom) return;

    onUpdateRoom({
      ...editingRoom,
      roomNumber: editRoomNumber,
      capacity: parseInt(editCapacity) || 4,
      block: editBlock,
      floor: parseInt(editFloor) || 1,
      price: parseFloat(editPrice) || 4500,
      priceType: editPriceType,
      status: editStatus
    });

    setShowEditRoomModal(false);
    setEditingRoom(null);
  };

  // Get occupants of a room
  const getOccupants = (roomNo: string) => {
    return students.filter(s => s.roomNumber === roomNo && s.status === 'Aktif');
  };

  // Excel (CSV) Export for Room Occupants
  const handleExportRoomOccupantsToExcel = (roomNo: string, occupantsList: Student[]) => {
    const headers = ['TC Kimlik No', 'Adı', 'Soyadı', 'Telefon', 'E-Posta', 'Oda Numarası', 'Veli Adı', 'Veli Telefon', 'Bakiye', 'Durum'];
    const rows = occupantsList.map(student => [
      student.tcNo,
      student.name,
      student.surname,
      student.phone,
      student.email,
      student.roomNumber,
      student.guardianName,
      student.guardianPhone,
      student.balance.toString(),
      student.status
    ]);

    const csvContent = "\uFEFF" + [headers, ...rows].map(e => e.map(val => `"${(val || '').replace(/"/g, '""')}"`).join(";")).join("\n");
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.setAttribute("href", url);
    link.setAttribute("download", `oda_${roomNo}_kalan_uye_listesi_${new Date().toISOString().split('T')[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="space-y-6">
      {/* Header section */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between space-y-4 md:space-y-0">
        <div>
          <h2 className="text-2xl font-sans font-bold text-slate-900 tracking-tight">Oda Yönetimi</h2>
          <p className="text-sm text-slate-500">Apart blokları, oda doluluk oranları, teknik bakım durumları ve oda ücretleri.</p>
        </div>
        
        <button
          onClick={() => setShowAddRoomModal(true)}
          className="flex items-center space-x-2 bg-indigo-600 hover:bg-indigo-700 text-white font-medium px-4 py-2.5 rounded-xl transition-all shadow-sm cursor-pointer self-start md:self-auto text-sm"
        >
          <Plus className="h-4.5 w-4.5" />
          <span>Yeni Oda Ekle</span>
        </button>
      </div>

      {/* Tabs / Filter Controls */}
      <div className="bg-white p-4 rounded-2xl border border-slate-100 shadow-sm flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="flex items-center space-x-2">
          <Filter className="h-4.5 w-4.5 text-slate-400" />
          <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">Blok Filtresi</span>
        </div>
        <div className="flex space-x-1.5 bg-slate-50 p-1 rounded-xl overflow-x-auto max-w-full">
          {['Tümü', ...uniqueBlocks].map((b) => (
            <button
              key={b}
              onClick={() => setSelectedBlock(b)}
              className={`px-4 py-1.5 rounded-lg text-xs font-semibold transition-all whitespace-nowrap ${
                selectedBlock === b 
                  ? 'bg-white text-slate-900 shadow-sm border border-slate-100' 
                  : 'text-slate-400 hover:text-slate-700'
              }`}
            >
              {b === 'Tümü' ? 'Tüm Odalar' : `${b} Blok`}
            </button>
          ))}
        </div>
      </div>

      {/* Rooms Visual Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
        {filteredRooms.length === 0 ? (
          <div className="col-span-full text-center py-12 text-slate-400">
            Filtreye uygun oda kaydı bulunamadı.
          </div>
        ) : (
          filteredRooms.map((room) => {
            const occupants = getOccupants(room.roomNumber);
            const isFull = occupants.length >= room.capacity;
            const percentage = (occupants.length / room.capacity) * 100;
            
            return (
              <div 
                key={room.id} 
                className={`bg-white rounded-2xl border transition-all hover:shadow-md flex flex-col overflow-hidden ${
                  room.status === 'Bakımda' 
                    ? 'border-amber-100 bg-amber-50/5' 
                    : isFull 
                      ? 'border-slate-200' 
                      : 'border-slate-100'
                }`}
              >
                {/* Room card header */}
                <div className="p-5 border-b border-slate-100/80 flex items-start justify-between">
                  <div className="flex items-center space-x-3">
                    <div className={`p-2.5 rounded-xl ${
                      room.status === 'Bakımda' 
                        ? 'bg-amber-100 text-amber-700' 
                        : isFull 
                          ? 'bg-rose-50 text-rose-600' 
                          : 'bg-emerald-50 text-emerald-600'
                    }`}>
                      <BedDouble className="h-5 w-5" />
                    </div>
                    <div>
                      <h3 className="font-bold text-slate-900 text-base">{room.block} Blok - {room.roomNumber}</h3>
                      <p className="text-xs text-slate-400">{room.floor}. Kat • {room.price.toLocaleString('tr-TR')} ₺ / {room.priceType || 'Aylık'}</p>
                    </div>
                  </div>

                  <span className={`text-[10px] font-bold uppercase tracking-wide px-2 py-0.5 rounded-md border ${
                    room.status === 'Bakımda' 
                      ? 'bg-amber-50 border-amber-200 text-amber-700' 
                      : isFull 
                        ? 'bg-rose-50 border-rose-100 text-rose-700' 
                        : 'bg-emerald-50 border-emerald-100 text-emerald-700'
                  }`}>
                    {room.status}
                  </span>
                </div>

                {/* Occupancy visual bar */}
                <div className="px-5 pt-4">
                  <div className="flex justify-between items-center text-xs font-medium text-slate-500 mb-1.5">
                    <span>Doluluk</span>
                    <span>{occupants.length} / {room.capacity} Üye</span>
                  </div>
                  <div className="w-full bg-slate-100 h-2 rounded-full overflow-hidden">
                    <div 
                      className={`h-full rounded-full transition-all duration-300 ${
                        room.status === 'Bakımda' 
                          ? 'bg-amber-400' 
                          : isFull 
                            ? 'bg-rose-500' 
                            : 'bg-emerald-500'
                      }`}
                      style={{ width: `${percentage}%` }}
                    ></div>
                  </div>
                </div>

                {/* Occupants list (inner card) */}
                <div className="p-5 flex-1 flex flex-col justify-between">
                  <div className="space-y-2">
                    <div className="flex items-center justify-between mb-1">
                      <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">Odadakiler</span>
                      {occupants.length > 0 && (
                        <button
                          type="button"
                          onClick={() => handleExportRoomOccupantsToExcel(room.roomNumber, occupants)}
                          className="flex items-center space-x-1 text-[10px] font-semibold text-emerald-600 hover:text-emerald-700 hover:bg-emerald-50 px-1.5 py-0.5 rounded transition-all cursor-pointer border border-emerald-100"
                          title="Odada Kalan Üyeleri Excel Olarak İndir"
                        >
                          <Download className="h-3 w-3" />
                          <span>Excel İndir</span>
                        </button>
                      )}
                    </div>
                    {occupants.length === 0 ? (
                      <span className="text-xs text-slate-400 italic block py-1">Oda boş</span>
                    ) : (
                      <div className="space-y-1.5">
                        {occupants.map((student) => (
                          <div key={student.id} className="flex items-center space-x-2 text-xs text-slate-600 bg-slate-50 px-2 py-1.5 rounded-lg border border-slate-100">
                            <span className="h-1.5 w-1.5 rounded-full bg-indigo-500 shrink-0"></span>
                            <span className="font-semibold truncate">{student.name} {student.surname}</span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Actions inside card */}
                  <div className="mt-6 pt-4 border-t border-slate-100 flex items-center justify-between">
                    {/* Status Toggle buttons */}
                    <div className="flex space-x-1">
                      <button
                        onClick={() => onUpdateRoomStatus(room.id, 'Mevcut')}
                        className={`p-1.5 rounded-lg transition-colors border ${
                          room.status === 'Mevcut'
                            ? 'bg-emerald-50 border-emerald-200 text-emerald-700'
                            : 'border-slate-100 text-slate-400 hover:bg-slate-50'
                        }`}
                        title="Odayı Kullanıma Aç"
                      >
                        <CheckCircle className="h-4 w-4" />
                      </button>
                      <button
                        onClick={() => onUpdateRoomStatus(room.id, 'Bakımda')}
                        className={`p-1.5 rounded-lg transition-colors border ${
                          room.status === 'Bakımda'
                            ? 'bg-amber-50 border-amber-200 text-amber-700'
                            : 'border-slate-100 text-slate-400 hover:bg-slate-50'
                        }`}
                        title="Odayı Bakıma Al"
                      >
                        <Wrench className="h-4 w-4" />
                      </button>
                      <button
                        onClick={() => handleOpenEditModal(room)}
                        className="p-1.5 rounded-lg border border-slate-100 text-slate-400 hover:bg-indigo-50 hover:text-indigo-600 transition-colors"
                        title="Odayı Düzenle (Fiyat, Kapasite, Tip vb.)"
                      >
                        <Pencil className="h-4 w-4" />
                      </button>
                    </div>

                    <button
                      onClick={() => {
                        if (occupants.length > 0) {
                          setRoomAlertMessage(`Oda No: ${room.roomNumber} - İçinde aktif üye (${occupants.length} kişi) bulunan oda silinemez! Öncelikle üyeleri başka odaya aktarmalı veya kayıtlarını silmelisiniz.`);
                          return;
                        }
                        setRoomToDeleteId(room.id);
                        setRoomToDeleteNumber(room.roomNumber);
                      }}
                      className="p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600 rounded-lg transition-colors cursor-pointer"
                      title="Oda Kaydını Kaldır"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Add Room Modal */}
      {showAddRoomModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-100 shadow-xl max-w-md w-full overflow-hidden flex flex-col">
            {/* Header */}
            <div className="px-6 py-4 bg-slate-50 border-b border-slate-100 flex items-center justify-between">
              <div className="flex items-center space-x-2">
                <BedDouble className="h-5 w-5 text-indigo-600" />
                <h3 className="font-sans font-bold text-slate-900">Yeni Oda Ekle</h3>
              </div>
              <button
                onClick={() => setShowAddRoomModal(false)}
                className="p-1 hover:bg-slate-200 text-slate-400 hover:text-slate-600 rounded-full transition-colors"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Form */}
            <form onSubmit={handleAddRoomSubmit} className="p-6 space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-500 uppercase mb-1">Oda Numarası</label>
                  <input
                    type="text"
                    required
                    placeholder="Örn: 104"
                    value={roomNumber}
                    onChange={(e) => setRoomNumber(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-500 uppercase mb-1">Maksimum Kapasite</label>
                  <input
                    type="number"
                    required
                    min="1"
                    max="100"
                    placeholder="Örn: 4"
                    value={capacity}
                    onChange={(e) => setCapacity(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-500 uppercase mb-1">Blok (A, B, C...)</label>
                  <input
                    type="text"
                    required
                    list="blocks-list"
                    placeholder="Örn: A veya Erkek"
                    value={block}
                    onChange={(e) => setBlock(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                  <datalist id="blocks-list">
                    {uniqueBlocks.map(b => (
                      <option key={b} value={b} />
                    ))}
                  </datalist>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-500 uppercase mb-1">Bulunduğu Kat</label>
                  <input
                    type="number"
                    required
                    min="1"
                    max="6"
                    value={floor}
                    onChange={(e) => setFloor(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-500 uppercase mb-1">Oda Ücreti (₺)</label>
                  <input
                    type="number"
                    required
                    placeholder="4500"
                    value={price}
                    onChange={(e) => setPrice(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-500 uppercase mb-1">Fiyat Tipi</label>
                  <select
                    value={priceType}
                    onChange={(e) => setPriceType(e.target.value as 'Günlük' | 'Aylık' | '6 Aylık')}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 text-slate-700 font-medium"
                  >
                    <option value="Aylık">Aylık</option>
                    <option value="Günlük">Günlük</option>
                    <option value="6 Aylık">6 Aylık</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-500 uppercase mb-1">Oda Başlangıç Durumu</label>
                <select
                  value={status}
                  onChange={(e) => setStatus(e.target.value as 'Mevcut' | 'Dolu' | 'Bakımda')}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                >
                  <option value="Mevcut">Kullanıma Hazır (Mevcut)</option>
                  <option value="Bakımda">Arızalı / Bakımda</option>
                </select>
              </div>

              <div className="flex items-center justify-end space-x-3 pt-4 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setShowAddRoomModal(false)}
                  className="px-4 py-2 border border-slate-200 rounded-xl text-slate-600 hover:bg-slate-50 font-medium text-sm transition-all cursor-pointer"
                >
                  Vazgeç
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl font-medium text-sm transition-all shadow-sm cursor-pointer"
                >
                  Odayı Ekle
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Edit Room Modal */}
      {showEditRoomModal && editingRoom && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-100 shadow-xl max-w-md w-full overflow-hidden flex flex-col">
            {/* Header */}
            <div className="px-6 py-4 bg-slate-50 border-b border-slate-100 flex items-center justify-between">
              <div className="flex items-center space-x-2">
                <Pencil className="h-5 w-5 text-indigo-600" />
                <h3 className="font-sans font-bold text-slate-900">Oda Bilgilerini Düzenle</h3>
              </div>
              <button
                onClick={() => {
                  setShowEditRoomModal(false);
                  setEditingRoom(null);
                }}
                className="p-1 hover:bg-slate-200 text-slate-400 hover:text-slate-600 rounded-full transition-colors"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Form */}
            <form onSubmit={handleEditRoomSubmit} className="p-6 space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-500 uppercase mb-1">Oda Numarası</label>
                  <input
                    type="text"
                    required
                    placeholder="Örn: 104"
                    value={editRoomNumber}
                    onChange={(e) => setEditRoomNumber(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-500 uppercase mb-1">Maksimum Kapasite</label>
                  <input
                    type="number"
                    required
                    min="1"
                    max="100"
                    placeholder="Örn: 4"
                    value={editCapacity}
                    onChange={(e) => setEditCapacity(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-500 uppercase mb-1">Blok (A, B, C...)</label>
                  <input
                    type="text"
                    required
                    list="blocks-list"
                    placeholder="Örn: A veya Erkek"
                    value={editBlock}
                    onChange={(e) => setEditBlock(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-500 uppercase mb-1">Bulunduğu Kat</label>
                  <input
                    type="number"
                    required
                    min="1"
                    max="6"
                    value={editFloor}
                    onChange={(e) => setEditFloor(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-500 uppercase mb-1">Oda Ücreti (₺)</label>
                  <input
                    type="number"
                    required
                    placeholder="4500"
                    value={editPrice}
                    onChange={(e) => setEditPrice(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-500 uppercase mb-1">Fiyat Tipi</label>
                  <select
                    value={editPriceType}
                    onChange={(e) => setEditPriceType(e.target.value as 'Günlük' | 'Aylık' | '6 Aylık')}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 text-slate-700 font-medium"
                  >
                    <option value="Aylık">Aylık</option>
                    <option value="Günlük">Günlük</option>
                    <option value="6 Aylık">6 Aylık</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-500 uppercase mb-1">Oda Durumu</label>
                <select
                  value={editStatus}
                  onChange={(e) => setEditStatus(e.target.value as 'Mevcut' | 'Dolu' | 'Bakımda')}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-indigo-500 text-slate-700"
                >
                  <option value="Mevcut">Kullanıma Hazır (Mevcut)</option>
                  <option value="Dolu">Dolu</option>
                  <option value="Bakımda">Arızalı / Bakımda</option>
                </select>
              </div>

              <div className="flex items-center justify-end space-x-3 pt-4 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => {
                    setShowEditRoomModal(false);
                    setEditingRoom(null);
                  }}
                  className="px-4 py-2 border border-slate-200 rounded-xl text-slate-600 hover:bg-slate-50 font-medium text-sm transition-all cursor-pointer"
                >
                  Vazgeç
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl font-medium text-sm transition-all shadow-sm cursor-pointer"
                >
                  Değişiklikleri Kaydet
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Custom Alert Modal */}
      {roomAlertMessage && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-100 shadow-xl max-w-md w-full overflow-hidden flex flex-col p-6 space-y-4">
            <div className="flex items-center space-x-3 text-rose-600">
              <ShieldAlert className="h-6 w-6 shrink-0 animate-pulse" />
              <h3 className="font-sans font-bold text-slate-900 text-lg">Hata: Oda Silinemez!</h3>
            </div>
            
            <p className="text-slate-600 text-sm leading-relaxed">
              {roomAlertMessage}
            </p>
            
            <div className="flex justify-end pt-2">
              <button
                onClick={() => setRoomAlertMessage(null)}
                className="px-5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white font-medium rounded-xl text-sm transition-colors cursor-pointer shadow-sm"
              >
                Anladım
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Custom Delete Confirmation Modal */}
      {roomToDeleteId && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-slate-100 shadow-xl max-w-md w-full overflow-hidden flex flex-col p-6 space-y-4">
            <div className="flex items-center space-x-3 text-rose-600">
              <ShieldAlert className="h-6 w-6 shrink-0" />
              <h3 className="font-sans font-bold text-slate-900 text-lg">Oda Kalıcı Olarak Silinsin mi?</h3>
            </div>
            
            <p className="text-slate-600 text-sm leading-relaxed">
              <strong>Oda {roomToDeleteNumber}</strong> kaydını <span className="text-rose-600 font-semibold">KALICI olarak</span> silmek istediğinize emin misiniz? Bu işlem geri alınamaz!
            </p>
            
            <div className="flex space-x-3 justify-end pt-2">
              <button
                onClick={() => {
                  setRoomToDeleteId(null);
                  setRoomToDeleteNumber('');
                }}
                className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-medium rounded-xl text-sm transition-colors cursor-pointer"
              >
                İptal Et
              </button>
              <button
                onClick={() => {
                  onDeleteRoom(roomToDeleteId);
                  setRoomToDeleteId(null);
                  setRoomToDeleteNumber('');
                }}
                className="px-4 py-2 bg-rose-600 hover:bg-rose-700 text-white font-medium rounded-xl text-sm transition-colors cursor-pointer"
              >
                Evet, Kalıcı Olarak Sil
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
