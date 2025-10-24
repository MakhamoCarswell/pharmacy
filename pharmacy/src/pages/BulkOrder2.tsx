import { useState, useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { FaChevronLeft, FaCheck } from 'react-icons/fa';
import type {
  DashboardContext,
  OrderItem,
  CombinedMedication
} from '../types/Pharmacy';

import { useOutletContext } from 'react-router-dom';


const BulkOrderPage = () => {
  const { practitioner } = useOutletContext<DashboardContext>();
  const location = useLocation();
  const navigate = useNavigate();
  const [medications, setMedications] = useState<CombinedMedication[]>([]);
  const [orderItems, setOrderItems] = useState<OrderItem[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showConfirmation, setShowConfirmation] = useState(false);

  useEffect(() => {
    if (location.state?.medications) {
      setMedications(location.state.medications);
      setOrderItems(location.state.medications.map((med: { medicationId: unknown; }) => ({
        medicationId: med.medicationId,
        quantity: 1,
        supplier: '',
        priority: 'low',
        notes: ''
      })));
    } else {
      navigate('/dashboard/stock-management');
    }
  }, [location.state, navigate]);

  const updateOrderItem = (index: number, field: keyof OrderItem, value: unknown) => {
    setOrderItems(prev => {
      const newItems = [...prev];
      newItems[index] = { ...newItems[index], [field]: value };
      return newItems;
    });
  };

  const calculateCost = (qty: number): string => {
    const basePrice = 50;
    const total = basePrice * qty;
    return `R${total}`;
  };

  const calculateExpectedDate = (): string => {
    const now = new Date();
    now.setDate(now.getDate() + 7);
    return now.toLocaleDateString('en-US', { 
      weekday: 'long', 
      year: 'numeric', 
      month: 'long', 
      day: 'numeric' 
    });
  };

  const generateRequestId = () => {
    return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function(c) {
      const r = Math.random() * 16 | 0;
      const v = c === 'x' ? r : (r & 0x3 | 0x8);
      return v.toString(16);
    });
  };

  const generateIdentifier = () => {
    const now = new Date();
    const dateStr = now.toISOString().slice(0, 10).replace(/-/g, '');
    const randomNum = Math.floor(Math.random() * 1000).toString().padStart(3, '0');
    return `MR-${dateStr}-${randomNum}`;
  };

  const createBulkOrderNotification = async (orderIds: string[]) => {
    const serverUrl = import.meta.env.VITE_SERVER_URL || 'http://localhost:5000';
    try {
      const now = new Date().toISOString();
      
      const notificationData = {
        type: "order",
        sendTo: {
          all: false,
          special: {
            "userUID1": practitioner.identifier
          }
        },
        viewedBy: {},
        origin: {
          originName: "Bulk order placed",
          priority: "normal",
          timeStamp: now
        },
        order: {
          orderPriority: "normal",
          cost: "Multiple items",
          quantity: orderItems.length,
          supplier: "Multiple suppliers",
          expectedDate: calculateExpectedDate(),
          notes: `${orderItems.length} items ordered in bulk`,
          status: "active",
          wasNotified: true
        },
        message: {
          senderUID: practitioner.practitionerId,
          text: `Bulk order placed for ${orderItems.length} medications (Order IDs: ${orderIds.join(', ')})`
        },
        createdAt: now
      };

      const response = await fetch(`${serverUrl}/api/notification`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(notificationData),
      });

      if (!response.ok) {
        console.error('Notification creation failed:', response.statusText);
      }
    } catch (err) {
      console.error('Error creating notification:', err);
    }
  };

  const prepareOrder = () => {
    if (orderItems.some(item => !item.supplier)) {
      setError('Please select a supplier for all medications');
      return;
    }
    setShowConfirmation(true);
  };

const submitOrders = async () => {
  setSubmitting(true);
  setError(null);
  
  try {
    const serverUrl = import.meta.env.VITE_SERVER_URL || 'http://localhost:5000';
    const now = new Date();
    const formattedDate = now.toISOString().slice(0, 16).replace('T', ' ');
    const orderIds: string[] = [];

    const orderPromises = orderItems.map(item => {
      const med = medications.find(m => m.medicationId === item.medicationId);
      if (!med) return Promise.resolve();

      const orderId = generateIdentifier();
      orderIds.push(orderId);

      const orderData = {
        requestId: generateRequestId(),
        identifier: orderId,
        status: "active",
        intent: "order",
        patientId: "c7b9f0e4-3d4a-4b67-b2c8-5a70f7f01f23",
        authoredOn: formattedDate,
        requesterId: practitioner.practitionerId,
        dosageInstruction: item.notes || `Order for ${med.ingredient}`,
        dispenseRequestQuantity: item.quantity,
        isActive: 1,
        createdBy: practitioner.practitionerId,
        createdDate: formattedDate,
        updatedBy: null,
        updatedDate: null,
        deletedBy: null,
        deletedDate: null,
        medicationId: item.medicationId,
        supplier: item.supplier,
        priority: item.priority
      };

      return fetch(`${serverUrl}/api/med-req`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(orderData),
      });
    });

    await Promise.all(orderPromises);
    await createBulkOrderNotification(orderIds);
    
    navigate('/dashboard/stock-management', { 
      state: { 
        success: true,
        message: `${orderItems.length} orders placed successfully`
      } 
    });
  } catch (err) {
    console.error('Order submission error:', err);
    setError('Failed to place some orders. Please try again.');
    setSubmitting(false);
    setShowConfirmation(false);
  }
};

  if (!medications.length) {
    return (
      <div className="flex-1 bg-gray-50 p-6 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-blue-500 mx-auto mb-4"></div>
          <p className="text-gray-600">Loading medication details...</p>
        </div>
      </div>
    );
  }

  return (
    <main className="flex-1 bg-gray-50 p-6 min-h-screen">
      <div className="max-w-6xl mx-auto">
        <div className="mb-6">
          <button 
            onClick={() => navigate('/dashboard/stock-management')}
            className="flex items-center text-blue-600 hover:text-blue-800 transition-colors duration-200"
          >
            <FaChevronLeft className="mr-2" />
            Back to Stock Management
          </button>
        </div>

        <div className="bg-white rounded-xl shadow-md overflow-hidden">
          <div className="p-8">
            <div className="mb-8">
              <h1 className="text-2xl font-bold text-gray-800">Bulk Medication Order</h1>
              <p className="text-gray-600 mt-1">Order multiple medications at once</p>
            </div>

            <div className="space-y-6">
              {medications.map((med, index) => (
                <div key={med.medicationId} className="border border-gray-200 rounded-lg p-6">
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-6">
                    <div>
                      <h3 className="font-medium text-gray-800">{med.ingredient}</h3>
                      <p className="text-sm text-gray-600">{med.code}</p>
                    </div>
                    <div>
                      <p className="text-sm text-gray-500">Manufacturer</p>
                      <p className="font-medium">{med.manufacturer}</p>
                    </div>
                    <div>
                      <p className="text-sm text-gray-500">Current Stock</p>
                      <p className="font-medium">{med.stock} units</p>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
                    <div>
                      <label htmlFor={`supplier-${index}`} className="block text-sm font-medium text-gray-700 mb-2">
                        Supplier <span className="text-red-500">*</span>
                      </label>
                      <select
                        id={`supplier-${index}`}
                        className="block w-full px-4 py-2 border border-gray-300 rounded-lg shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                        value={orderItems[index]?.supplier || ''}
                        onChange={(e) => updateOrderItem(index, 'supplier', e.target.value)}
                        required
                      >
                        <option value="">Select Supplier</option>
                        <option value="Clicks">Clicks</option>
                        <option value="Dis-Chem">Dis-Chem</option>
                        <option value="PharmaDirect">PharmaDirect</option>
                        <option value="MediRite">MediRite</option>
                      </select>
                    </div>

                    <div>
                      <label htmlFor={`quantity-${index}`} className="block text-sm font-medium text-gray-700 mb-2">
                        Quantity <span className="text-red-500">*</span>
                      </label>
                      <input
                        type="number"
                        id={`quantity-${index}`}
                        min="1"
                        max="1000"
                        className="block w-full px-4 py-2 border border-gray-300 rounded-lg shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                        value={orderItems[index]?.quantity || 1}
                        onChange={(e) => updateOrderItem(index, 'quantity', Math.max(1, parseInt(e.target.value) || 1))}
                        required
                      />
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        Priority <span className="text-red-500">*</span>
                      </label>
                      <div className="flex space-x-4 mt-1">
                        <label className="inline-flex items-center">
                          <input
                            type="radio"
                            className="h-5 w-5 text-blue-600 focus:ring-blue-500"
                            checked={orderItems[index]?.priority === 'low'}
                            onChange={() => updateOrderItem(index, 'priority', 'low')}
                          />
                          <span className="ml-2 text-gray-700">Low</span>
                        </label>
                        <label className="inline-flex items-center">
                          <input
                            type="radio"
                            className="h-5 w-5 text-blue-600 focus:ring-blue-500"
                            checked={orderItems[index]?.priority === 'high'}
                            onChange={() => updateOrderItem(index, 'priority', 'high')}
                          />
                          <span className="ml-2 text-gray-700">High</span>
                        </label>
                      </div>
                    </div>

                    <div>
                      <label htmlFor={`notes-${index}`} className="block text-sm font-medium text-gray-700 mb-2">
                        Notes
                      </label>
                      <input
                        type="text"
                        id={`notes-${index}`}
                        className="block w-full px-4 py-2 border border-gray-300 rounded-lg shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                        value={orderItems[index]?.notes || ''}
                        onChange={(e) => updateOrderItem(index, 'notes', e.target.value)}
                        placeholder="Special instructions..."
                      />
                    </div>
                  </div>
                </div>
              ))}
            </div>

            {error && (
              <div className="mt-6 bg-red-50 border-l-4 border-red-500 p-4">
                <div className="flex">
                  <div className="flex-shrink-0">
                    <svg className="h-5 w-5 text-red-500" fill="currentColor" viewBox="0 0 20 20">
                      <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" />
                    </svg>
                  </div>
                  <div className="ml-3">
                    <p className="text-sm text-red-700">{error}</p>
                  </div>
                </div>
              </div>
            )}

            <div className="mt-8 flex justify-end space-x-4 pt-6 border-t border-gray-200">
              <button
                type="button"
                onClick={() => navigate('/dashboard/stock-management')}
                className="px-6 py-2 border border-gray-300 rounded-lg text-sm font-medium text-gray-700 bg-white hover:bg-gray-50"
              >
                Cancel
              </button>
              <button
  type="button"
  onClick={prepareOrder}
  className="px-6 py-2 border border-transparent rounded-lg shadow-sm text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500"
  disabled={submitting}
>
  Review Order
</button>
            </div>
          </div>
        </div>
      </div>

      {/* Confirmation Dialog */}
      {showConfirmation && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-lg shadow-xl max-w-2xl w-full max-h-[80vh] overflow-y-auto">
            <div className="p-6">
              <div className="flex items-center mb-4">
                <div className="mr-4 flex-shrink-0 flex items-center justify-center h-12 w-12 rounded-full bg-blue-100 text-blue-600">
                  <FaCheck className="h-6 w-6" />
                </div>
                <h3 className="text-lg leading-6 font-medium text-gray-900">
                  Confirm Bulk Order ({orderItems.length} items)
                </h3>
              </div>
              
              <div className="mt-4 space-y-4">
                <p className="text-sm text-gray-500">
                  Please review your order details before submitting:
                </p>

                <div className="space-y-4">
                  {orderItems.map((item, index) => {
                    const med = medications.find(m => m.medicationId === item.medicationId);
                    return (
                      <div key={index} className="bg-gray-50 p-4 rounded-lg">
                        <h4 className="font-medium text-gray-800 mb-2">{med?.ingredient}</h4>
                        <div className="grid grid-cols-2 gap-4 text-sm">
                          <div>
                            <p className="text-gray-500">Quantity</p>
                            <p className="font-medium">{item.quantity} units</p>
                          </div>
                          <div>
                            <p className="text-gray-500">Supplier</p>
                            <p className="font-medium">{item.supplier}</p>
                          </div>
                          <div>
                            <p className="text-gray-500">Priority</p>
                            <p className="font-medium capitalize">{item.priority}</p>
                          </div>
                          <div>
                            <p className="text-gray-500">Estimated Cost</p>
                            <p className="font-medium">{calculateCost(item.quantity)}</p>
                          </div>
                          {item.notes && (
                            <div className="col-span-2">
                              <p className="text-gray-500">Notes</p>
                              <p className="font-medium">{item.notes}</p>
                            </div>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>

                <div className="bg-blue-50 p-4 rounded-lg">
                  <p className="text-sm text-blue-700">
                    <strong>Expected Delivery:</strong> {calculateExpectedDate()}
                  </p>
                </div>

                <p className="text-sm text-gray-500">
                  By confirming, these orders will be submitted to the suppliers and notifications will be sent to relevant staff.
                </p>
              </div>
            </div>
            
            <div className="bg-gray-50 px-4 py-3 sm:px-6 sm:flex sm:flex-row-reverse">
              <button
  type="button"
  className="w-full inline-flex justify-center rounded-md border border-transparent shadow-sm px-4 py-2 bg-blue-600 text-base font-medium text-white hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 sm:ml-3 sm:w-auto sm:text-sm disabled:opacity-75"
  onClick={submitOrders}
  disabled={submitting}
>
  {submitting ? (
    <span className="flex items-center justify-center">
      <svg className="animate-spin -ml-1 mr-2 h-4 w-4 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
      </svg>
      Processing...
    </span>
  ) : 'Confirm Orders'}
</button>
              <button
                type="button"
                className="mt-3 w-full inline-flex justify-center rounded-md border border-gray-300 shadow-sm px-4 py-2 bg-white text-base font-medium text-gray-700 hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 sm:mt-0 sm:ml-3 sm:w-auto sm:text-sm"
                onClick={() => setShowConfirmation(false)}
                disabled={submitting}
              >
                Cancel
              </button>
            </div>
          </div>
        </div>
      )}
    </main>
  );
};

export default BulkOrderPage;