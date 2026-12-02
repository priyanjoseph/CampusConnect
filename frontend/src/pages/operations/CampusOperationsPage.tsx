import React, { useState, useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { api } from '../../services/api';
import { LibraryBook, TransportRoute, TransportVehicle, InventoryItem } from '../../types/erp';
import { 
  Building2, 
  BookOpen, 
  Bus, 
  Package, 
  Plus, 
  Search, 
  AlertTriangle, 
  CheckCircle,
  Phone,
  X
} from 'lucide-react';
import { useToast } from '../../components/ui/Toast';

export const CampusOperationsPage: React.FC = () => {
  const { addToast } = useToast();
  const location = useLocation();
  const [activeTab, setActiveTab] = useState<'library' | 'transport'>('library');

  // Sync hash routing with operations tab
  useEffect(() => {
    const rawHash = location.hash.replace('#', '');
    if (rawHash === 'library') setActiveTab('library');
    else if (rawHash === 'transport') setActiveTab('transport');
  }, [location.hash]);
  
  const [books, setBooks] = useState<LibraryBook[]>([]);
  const [routes, setRoutes] = useState<TransportRoute[]>([]);
  const [vehicles, setVehicles] = useState<TransportVehicle[]>([]);
  const [inventory, setInventory] = useState<InventoryItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  // Modals
  const [showBookModal, setShowBookModal] = useState(false);
  const [showRouteModal, setShowRouteModal] = useState(false);
  const [showVehicleModal, setShowVehicleModal] = useState(false);
  const [showItemModal, setShowItemModal] = useState(false);

  // Forms
  const [newBook, setNewBook] = useState({
    title: '',
    author: '',
    isbn: '',
    category: 'Science',
    totalCopies: 5,
    availableCopies: 5
  });

  const [newRoute, setNewRoute] = useState({
    routeName: 'Route 101 - North Valley',
    routeCode: 'RT-101',
    startPoint: 'North Terminal',
    endPoint: 'Downtown Campus'
  });

  const [newVehicle, setNewVehicle] = useState({
    vehicleNumber: 'BUS-401',
    vehicleType: 'BUS',
    capacity: 45,
    driverName: 'John Miller',
    driverPhone: '+1 555-0188',
    status: 'ACTIVE' as const
  });

  const [newItem, setNewItem] = useState({
    itemName: 'A4 Printing Paper Ream',
    itemCode: 'STA-PPR-01',
    category: 'Stationery',
    quantity: 120,
    unit: 'reams',
    minThreshold: 20,
    unitCost: 6.50
  });

  const loadData = async () => {
    setIsLoading(true);
    try {
      const [bk, rt, vh, inv] = await Promise.all([
        api.getLibraryBooks().catch(() => []),
        api.getTransportRoutes().catch(() => []),
        api.getTransportVehicles().catch(() => []),
        api.getInventoryItems().catch(() => [])
      ]);
      setBooks(bk);
      setRoutes(rt);
      setVehicles(vh);
      setInventory(inv);
    } catch (err: any) {
      addToast('Failed to load campus operations data: ' + err.message, 'error');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleCreateBook = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await api.createLibraryBook({
        ...newBook,
        availableCopies: newBook.totalCopies
      });
      addToast('Library book added to catalog', 'success');
      setShowBookModal(false);
      loadData();
    } catch (err: any) {
      addToast(err.message, 'error');
    }
  };

  const handleCreateRoute = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await api.createTransportRoute(newRoute);
      addToast('Transport route registered', 'success');
      setShowRouteModal(false);
      loadData();
    } catch (err: any) {
      addToast(err.message, 'error');
    }
  };

  const handleCreateVehicle = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await api.createTransportVehicle(newVehicle);
      addToast('Vehicle added to fleet', 'success');
      setShowVehicleModal(false);
      loadData();
    } catch (err: any) {
      addToast(err.message, 'error');
    }
  };

  const handleCreateItem = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await api.createInventoryItem(newItem);
      addToast('Inventory item added to register', 'success');
      setShowItemModal(false);
      loadData();
    } catch (err: any) {
      addToast(err.message, 'error');
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white dark:bg-slate-900 p-6 rounded-2xl border border-[#E2E8F0] dark:border-slate-800 shadow-xs">
        <div>
          <div className="flex items-center space-x-2">
            <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-orange-100 text-orange-900 dark:bg-orange-950 dark:text-orange-300 border border-orange-200 dark:border-orange-800">
              Module 11: Campus Operations
            </span>
          </div>
          <h1 className="text-2xl font-bold text-[#0B3D91] dark:text-white mt-1">Campus Operations & Logistics</h1>
          <p className="text-xs text-gray-500 dark:text-gray-400">Library media repository and transport fleet routes.</p>
        </div>
      </div>

      {/* Tabs */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-[#E2E8F0] dark:border-slate-800 p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-gray-100 dark:border-slate-800 pb-4">
          <div className="flex items-center space-x-2">
            <button
              onClick={() => setActiveTab('library')}
              className={`px-4 py-2 rounded-xl text-xs font-bold transition-all flex items-center space-x-1.5 ${
                activeTab === 'library' ? 'bg-[#0B3D91] text-white dark:bg-emerald-600' : 'text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-slate-800'
              }`}
            >
              <BookOpen className="w-4 h-4" />
              <span>Library Catalog ({books.length})</span>
            </button>
            <button
              onClick={() => setActiveTab('transport')}
              className={`px-4 py-2 rounded-xl text-xs font-bold transition-all flex items-center space-x-1.5 ${
                activeTab === 'transport' ? 'bg-[#0B3D91] text-white dark:bg-emerald-600' : 'text-gray-600 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-slate-800'
              }`}
            >
              <Bus className="w-4 h-4" />
              <span>Transport Fleet ({routes.length} Routes)</span>
            </button>
          </div>

          <div>
            {activeTab === 'library' && (
              <button
                onClick={() => setShowBookModal(true)}
                className="px-3 py-1.5 bg-[#0B3D91] dark:bg-emerald-600 text-white rounded-xl text-xs font-semibold flex items-center space-x-1"
              >
                <Plus className="w-4 h-4" />
                <span>Add Book</span>
              </button>
            )}
            {activeTab === 'transport' && (
              <div className="flex space-x-2">
                <button
                  onClick={() => setShowRouteModal(true)}
                  className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 text-slate-800 dark:text-slate-200 rounded-xl text-xs font-semibold flex items-center space-x-1"
                >
                  <Plus className="w-4 h-4" />
                  <span>New Route</span>
                </button>
                <button
                  onClick={() => setShowVehicleModal(true)}
                  className="px-3 py-1.5 bg-[#0B3D91] dark:bg-emerald-600 text-white rounded-xl text-xs font-semibold flex items-center space-x-1"
                >
                  <Plus className="w-4 h-4" />
                  <span>Add Bus / Vehicle</span>
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Tab 1: Library */}
        {activeTab === 'library' && (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="text-[11px] uppercase tracking-wider text-gray-400 border-b border-gray-100 dark:border-slate-800">
                <tr>
                  <th className="py-3 px-4">ISBN</th>
                  <th className="py-3 px-4">Title</th>
                  <th className="py-3 px-4">Author</th>
                  <th className="py-3 px-4">Category</th>
                  <th className="py-3 px-4">Available / Total</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 dark:divide-slate-800">
                {books.map(b => (
                  <tr key={b.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/50">
                    <td className="py-3.5 px-4 font-mono font-bold text-gray-700 dark:text-gray-300">{b.isbn}</td>
                    <td className="py-3.5 px-4 font-bold text-gray-900 dark:text-white">{b.title}</td>
                    <td className="py-3.5 px-4 text-gray-600 dark:text-gray-400">{b.author}</td>
                    <td className="py-3.5 px-4">
                      <span className="px-2 py-0.5 bg-blue-50 dark:bg-blue-950/40 text-blue-800 dark:text-blue-300 rounded text-[10px] font-semibold">
                        {b.category}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 font-mono">
                      <span className="font-bold text-emerald-600">{b.availableCopies}</span> / {b.totalCopies} copies
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* Tab 2: Transport */}
        {activeTab === 'transport' && (
          <div className="space-y-6">
            <div>
              <h3 className="text-xs font-bold uppercase tracking-wider text-gray-400 mb-3">Bus Fleet</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {vehicles.map(v => (
                  <div key={v.id} className="p-4 bg-slate-50 dark:bg-slate-800 rounded-2xl border border-gray-100 dark:border-slate-700 space-y-2">
                    <div className="flex justify-between items-center">
                      <span className="font-mono font-bold text-gray-900 dark:text-white">{v.vehicleNumber}</span>
                      <span className="px-2 py-0.5 bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300 rounded text-[10px] font-bold">
                        {v.status}
                      </span>
                    </div>
                    <div className="text-xs text-gray-500">Capacity: {v.capacity} seats</div>
                    <div className="text-xs text-gray-700 dark:text-gray-300 flex items-center justify-between pt-1 border-t border-gray-200 dark:border-slate-700">
                      <span>Driver: {v.driverName}</span>
                      {v.driverPhone ? (
                        <a
                          href={`tel:${v.driverPhone.replace(/[^\d+]/g, '')}`}
                          onClick={() => addToast(`Initiating telephone call to ${v.driverName} (${v.driverPhone})`, 'info')}
                          className="px-2.5 py-1 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:hover:bg-emerald-900 dark:text-emerald-300 rounded-lg font-semibold flex items-center transition-all border border-emerald-200 dark:border-emerald-800"
                          title={`Direct Phone Dial: ${v.driverPhone}`}
                        >
                          <Phone className="w-3 h-3 mr-1 text-emerald-600 dark:text-emerald-400" />
                          <span>Call {v.driverPhone}</span>
                        </a>
                      ) : (
                        <button
                          type="button"
                          onClick={() => addToast(`No phone number registered for ${v.driverName}`, 'warning')}
                          className="px-2.5 py-1 bg-slate-100 dark:bg-slate-800 text-gray-400 rounded-lg flex items-center text-xs"
                          title="No phone number on record"
                        >
                          <Phone className="w-3 h-3 mr-1" />
                          <span>No Phone</span>
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div>
              <h3 className="text-xs font-bold uppercase tracking-wider text-gray-400 mb-3">Bus Routes</h3>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="text-[11px] uppercase tracking-wider text-gray-400 border-b border-gray-100 dark:border-slate-800">
                    <tr>
                      <th className="py-3 px-4">Route Code</th>
                      <th className="py-3 px-4">Route Name</th>
                      <th className="py-3 px-4">Starting Point</th>
                      <th className="py-3 px-4">Destination</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100 dark:divide-slate-800">
                    {routes.map(r => (
                      <tr key={r.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/50">
                        <td className="py-3.5 px-4 font-mono font-bold text-gray-700 dark:text-gray-300">{r.routeCode}</td>
                        <td className="py-3.5 px-4 font-bold text-gray-900 dark:text-white">{r.routeName}</td>
                        <td className="py-3.5 px-4 text-gray-600 dark:text-gray-400">{r.startPoint}</td>
                        <td className="py-3.5 px-4 text-gray-600 dark:text-gray-400">{r.endPoint}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Modal: Add Book */}
      {showBookModal && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 rounded-2xl p-6 max-w-sm w-full border border-gray-200 dark:border-slate-800 shadow-xl space-y-4">
            <h2 className="text-lg font-bold text-gray-900 dark:text-white">Add Book to Library</h2>
            <form onSubmit={handleCreateBook} className="space-y-3 text-xs">
              <div>
                <label className="block text-gray-600 dark:text-gray-400 font-semibold mb-1">Title *</label>
                <input
                  required
                  type="text"
                  value={newBook.title}
                  onChange={(e) => setNewBook({ ...newBook, title: e.target.value })}
                  className="w-full px-3 py-2 border rounded-xl dark:bg-slate-800 dark:border-slate-700 dark:text-white"
                />
              </div>
              <div>
                <label className="block text-gray-600 dark:text-gray-400 font-semibold mb-1">Author *</label>
                <input
                  required
                  type="text"
                  value={newBook.author}
                  onChange={(e) => setNewBook({ ...newBook, author: e.target.value })}
                  className="w-full px-3 py-2 border rounded-xl dark:bg-slate-800 dark:border-slate-700 dark:text-white"
                />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-gray-600 dark:text-gray-400 font-semibold mb-1">ISBN *</label>
                  <input
                    required
                    type="text"
                    value={newBook.isbn}
                    onChange={(e) => setNewBook({ ...newBook, isbn: e.target.value })}
                    className="w-full px-3 py-2 border rounded-xl dark:bg-slate-800 dark:border-slate-700 dark:text-white"
                    placeholder="978-0..."
                  />
                </div>
                <div>
                  <label className="block text-gray-600 dark:text-gray-400 font-semibold mb-1">Total Copies</label>
                  <input
                    type="number"
                    value={newBook.totalCopies}
                    onChange={(e) => setNewBook({ ...newBook, totalCopies: Number(e.target.value) })}
                    className="w-full px-3 py-2 border rounded-xl dark:bg-slate-800 dark:border-slate-700 dark:text-white"
                  />
                </div>
              </div>
              <div className="flex justify-end space-x-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowBookModal(false)}
                  className="px-4 py-2 border rounded-xl font-semibold dark:border-slate-700 dark:text-gray-300"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-[#0B3D91] text-white rounded-xl font-bold dark:bg-emerald-600"
                >
                  Save Book
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal: Add Route */}
      {showRouteModal && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 rounded-2xl p-6 max-w-sm w-full border border-gray-200 dark:border-slate-800 shadow-xl space-y-4">
            <h2 className="text-lg font-bold text-gray-900 dark:text-white">Create Transport Route</h2>
            <form onSubmit={handleCreateRoute} className="space-y-3 text-xs">
              <div>
                <label className="block text-gray-600 dark:text-gray-400 font-semibold mb-1">Route Name *</label>
                <input
                  required
                  type="text"
                  value={newRoute.routeName}
                  onChange={(e) => setNewRoute({ ...newRoute, routeName: e.target.value })}
                  className="w-full px-3 py-2 border rounded-xl dark:bg-slate-800 dark:border-slate-700 dark:text-white"
                />
              </div>
              <div>
                <label className="block text-gray-600 dark:text-gray-400 font-semibold mb-1">Route Code *</label>
                <input
                  required
                  type="text"
                  value={newRoute.routeCode}
                  onChange={(e) => setNewRoute({ ...newRoute, routeCode: e.target.value })}
                  className="w-full px-3 py-2 border rounded-xl dark:bg-slate-800 dark:border-slate-700 dark:text-white"
                />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-gray-600 dark:text-gray-400 font-semibold mb-1">Start Point</label>
                  <input
                    type="text"
                    value={newRoute.startPoint}
                    onChange={(e) => setNewRoute({ ...newRoute, startPoint: e.target.value })}
                    className="w-full px-3 py-2 border rounded-xl dark:bg-slate-800 dark:border-slate-700 dark:text-white"
                  />
                </div>
                <div>
                  <label className="block text-gray-600 dark:text-gray-400 font-semibold mb-1">Destination</label>
                  <input
                    type="text"
                    value={newRoute.endPoint}
                    onChange={(e) => setNewRoute({ ...newRoute, endPoint: e.target.value })}
                    className="w-full px-3 py-2 border rounded-xl dark:bg-slate-800 dark:border-slate-700 dark:text-white"
                  />
                </div>
              </div>
              <div className="flex justify-end space-x-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowRouteModal(false)}
                  className="px-4 py-2 border rounded-xl font-semibold dark:border-slate-700 dark:text-gray-300"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-[#0B3D91] text-white rounded-xl font-bold dark:bg-emerald-600"
                >
                  Save Route
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal: Add Vehicle */}
      {showVehicleModal && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 rounded-2xl p-6 max-w-sm w-full border border-gray-200 dark:border-slate-800 shadow-xl space-y-4">
            <h2 className="text-lg font-bold text-gray-900 dark:text-white">Register Bus / Vehicle</h2>
            <form onSubmit={handleCreateVehicle} className="space-y-3 text-xs">
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-gray-600 dark:text-gray-400 font-semibold mb-1">Vehicle Plate # *</label>
                  <input
                    required
                    type="text"
                    value={newVehicle.vehicleNumber}
                    onChange={(e) => setNewVehicle({ ...newVehicle, vehicleNumber: e.target.value })}
                    className="w-full px-3 py-2 border rounded-xl dark:bg-slate-800 dark:border-slate-700 dark:text-white"
                  />
                </div>
                <div>
                  <label className="block text-gray-600 dark:text-gray-400 font-semibold mb-1">Capacity *</label>
                  <input
                    required
                    type="number"
                    value={newVehicle.capacity}
                    onChange={(e) => setNewVehicle({ ...newVehicle, capacity: Number(e.target.value) })}
                    className="w-full px-3 py-2 border rounded-xl dark:bg-slate-800 dark:border-slate-700 dark:text-white"
                  />
                </div>
              </div>
              <div>
                <label className="block text-gray-600 dark:text-gray-400 font-semibold mb-1">Driver Name *</label>
                <input
                  required
                  type="text"
                  value={newVehicle.driverName}
                  onChange={(e) => setNewVehicle({ ...newVehicle, driverName: e.target.value })}
                  className="w-full px-3 py-2 border rounded-xl dark:bg-slate-800 dark:border-slate-700 dark:text-white"
                />
              </div>
              <div>
                <label className="block text-gray-600 dark:text-gray-400 font-semibold mb-1">Driver Phone *</label>
                <input
                  required
                  type="tel"
                  value={newVehicle.driverPhone}
                  onChange={(e) => setNewVehicle({ ...newVehicle, driverPhone: e.target.value })}
                  className="w-full px-3 py-2 border rounded-xl dark:bg-slate-800 dark:border-slate-700 dark:text-white"
                />
              </div>
              <div className="flex justify-end space-x-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowVehicleModal(false)}
                  className="px-4 py-2 border rounded-xl font-semibold dark:border-slate-700 dark:text-gray-300"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-[#0B3D91] text-white rounded-xl font-bold dark:bg-emerald-600"
                >
                  Save Vehicle
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal: Add Inventory Item */}
      {showItemModal && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white dark:bg-slate-900 rounded-2xl p-6 max-w-sm w-full border border-gray-200 dark:border-slate-800 shadow-xl space-y-4">
            <h2 className="text-lg font-bold text-gray-900 dark:text-white">Add Inventory Stock Item</h2>
            <form onSubmit={handleCreateItem} className="space-y-3 text-xs">
              <div>
                <label className="block text-gray-600 dark:text-gray-400 font-semibold mb-1">Item Name *</label>
                <input
                  required
                  type="text"
                  value={newItem.itemName}
                  onChange={(e) => setNewItem({ ...newItem, itemName: e.target.value })}
                  className="w-full px-3 py-2 border rounded-xl dark:bg-slate-800 dark:border-slate-700 dark:text-white"
                />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-gray-600 dark:text-gray-400 font-semibold mb-1">Item Code *</label>
                  <input
                    required
                    type="text"
                    value={newItem.itemCode}
                    onChange={(e) => setNewItem({ ...newItem, itemCode: e.target.value })}
                    className="w-full px-3 py-2 border rounded-xl dark:bg-slate-800 dark:border-slate-700 dark:text-white"
                  />
                </div>
                <div>
                  <label className="block text-gray-600 dark:text-gray-400 font-semibold mb-1">Category</label>
                  <input
                    type="text"
                    value={newItem.category}
                    onChange={(e) => setNewItem({ ...newItem, category: e.target.value })}
                    className="w-full px-3 py-2 border rounded-xl dark:bg-slate-800 dark:border-slate-700 dark:text-white"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-gray-600 dark:text-gray-400 font-semibold mb-1">Quantity</label>
                  <input
                    type="number"
                    value={newItem.quantity}
                    onChange={(e) => setNewItem({ ...newItem, quantity: Number(e.target.value) })}
                    className="w-full px-3 py-2 border rounded-xl dark:bg-slate-800 dark:border-slate-700 dark:text-white"
                  />
                </div>
                <div>
                  <label className="block text-gray-600 dark:text-gray-400 font-semibold mb-1">Unit Cost ($)</label>
                  <input
                    type="number"
                    step="0.01"
                    value={newItem.unitCost}
                    onChange={(e) => setNewItem({ ...newItem, unitCost: Number(e.target.value) })}
                    className="w-full px-3 py-2 border rounded-xl dark:bg-slate-800 dark:border-slate-700 dark:text-white"
                  />
                </div>
              </div>
              <div className="flex justify-end space-x-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowItemModal(false)}
                  className="px-4 py-2 border rounded-xl font-semibold dark:border-slate-700 dark:text-gray-300"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-[#0B3D91] text-white rounded-xl font-bold dark:bg-emerald-600"
                >
                  Save Item
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
export default CampusOperationsPage;

