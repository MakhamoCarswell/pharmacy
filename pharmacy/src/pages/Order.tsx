/* eslint-disable @typescript-eslint/no-unused-vars */
import  { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import type { DashboardContext, Medication, Stock } from '../types/Pharmacy';
import { useOutletContext } from 'react-router-dom';
import type {
  OrderDetails,
  CombinedMedication
} from '../types/Pharmacy';

const StockOrderPage = () => {
  const { practitioner } = useOutletContext<DashboardContext>();
  const { id } = useParams();
  const navigate = useNavigate();
  const [medication, setMedication] = useState<CombinedMedication | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [quantity, setQuantity] = useState(1);
  const [supplier, setSupplier] = useState('');
  const [priority, setPriority] = useState<'low' | 'high'>('low');
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [showConfirmation, setShowConfirmation] = useState(false);
  const [orderDetails, setOrderDetails] = useState<OrderDetails | null>(null);

  useEffect(() => {
    const fetchData = async () => {
      const serverUrl = import.meta.env.VITE_SERVER_URL || 'http://localhost:5000';
      try {
        setLoading(true);
        
        const [medResponse, stockResponse] = await Promise.all([
          fetch(`${serverUrl}/api/medication/${id}`),
          fetch(`${serverUrl}/api/stock?medicationId=${id}`)
        ]);

        if (!medResponse.ok || !stockResponse.ok) {
          throw new Error('Failed to fetch medication data');
        }

        const medData: Medication = await medResponse.json();
        const stockData: Stock[] = await stockResponse.json();
        
        const stockItem = stockData.find(s => s.medicationId === medData.medicationId);
        const stockQuantity = Number(stockItem?.quantity ?? 0);

        setMedication({
          ...medData,
          ingredient: medData.ingredient ?? '',
          stock: stockQuantity,
          batchNumber: stockItem?.batchNumber ?? 'N/A',
          expiryDate: stockItem?.expiryDate ? new Date(stockItem.expiryDate).toLocaleDateString() : 'N/A',
          status: stockItem
            ? (stockQuantity > 20
                ? 'In Stock'
                : stockQuantity > 0
                ? 'Low Stock'
                : 'Out of Stock')
            : 'No Stock'
        });
        
        setLoading(false);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'An unknown error occurred');
        setLoading(false);
      }
    };

    fetchData();
  }, [id]);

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

  const prepareOrderDetails = () => {
    if (!supplier) {
      setError('Please select a supplier');
      return;
    }
    
    const details: OrderDetails = {
      quantity,
      supplier,
      orderPriority: priority,
      notes,
      cost: calculateCost(quantity),
      expectedDate: calculateExpectedDate(),
      status: 'pending'
    };
    setOrderDetails(details);
    setShowConfirmation(true);
  };

  const createNotification = async (orderId: string) => {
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
          originName: "Your order has been placed",
          priority: "normal",
          timeStamp: now
        },
        order: {
          orderPriority: orderDetails?.orderPriority,
          cost: calculateCost(quantity),
          quantity: quantity,
          supplier: supplier,
          expectedDate: calculateExpectedDate(),
          notes: notes || "No additional notes",
          status: "active",
          wasNotified: true
        },
        message: {
          senderUID: practitioner.practitionerId,
          text: `Your order for ${medication?.ingredient} has been placed (Order ID: ${orderId})`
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

  const submitOrder = async () => {
    setSubmitting(true);
    setError(null);
    
    try {
      const serverUrl = import.meta.env.VITE_SERVER_URL || 'http://localhost:5000';
      const now = new Date();
      const formattedDate = now.toISOString().slice(0, 16).replace('T', ' ');

      const orderData = {
        requestId: generateRequestId(),
        identifier: generateIdentifier(),
        status: "active",
        intent: "order",
        patientId: "c7b9f0e4-3d4a-4b67-b2c8-5a70f7f01f23",
        authoredOn: formattedDate,
        requesterId: practitioner.practitionerId,
        dosageInstruction: notes || `Order for ${medication?.ingredient}`,
        dispenseRequestQuantity: quantity,
        isActive: 1,
        createdBy: practitioner.practitionerId,
        createdDate: formattedDate,
        updatedBy: null,
        updatedDate: null,
        deletedBy: null,
        deletedDate: null,
        medicationId: id,
        supplier,
        priority
      };

      const response = await fetch(`${serverUrl}/api/med-req`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(orderData),
      });

      const responseData = await response.json().catch(() => null);

      if (!response.ok) {
        throw {
          message: 'Failed to place order',
          status: response.status,
          statusText: response.statusText,
          url: response.url,
          responseData
        };
      }

      await createNotification(orderData.identifier);

      navigate('/dashboard/stock-management', { 
        state: { 
          success: true,
          orderId: orderData.identifier
        } 
      });
    } catch (err) {
      const errorDetails = {
        message: 'Failed to place order',
        ...(err as object),
      };

      console.error('Order submission error:', errorDetails);
      setError(errorDetails.message || 'Failed to place order');
      setSubmitting(false);
      setShowConfirmation(false);
    }
  };

  if (loading) {
    return (
      <div className="flex-1 bg-gray-50 p-6 flex items-center justify-center min-h-screen">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-blue-500 mx-auto mb-4"></div>
          <p className="text-gray-600">Loading medication details...</p>
        </div>
      </div>
    );
  }

  if (error && !showConfirmation) {
    return (
      <div className="flex-1 bg-gray-50 p-6 min-h-screen flex items-center justify-center">
        <div className="max-w-md w-full bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded relative">
          <div className="flex items-center">
            <svg className="h-5 w-5 mr-2" fill="currentColor" viewBox="0 0 20 20">
              <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" />
            </svg>
            <strong className="font-bold">Error loading medication</strong>
          </div>
          <span className="block sm:inline mt-2">{error}</span>
          <button 
            onClick={() => navigate('/dashboard/stock-management')}
            className="mt-4 bg-red-500 hover:bg-red-600 text-white px-3 py-1 rounded text-sm"
          >
            Back to Stock Management
          </button>
        </div>
      </div>
    );
  }

  if (!medication) {
    return (
      <div className="flex-1 bg-gray-50 p-6 min-h-screen flex items-center justify-center">
        <div className="max-w-md w-full bg-yellow-100 border border-yellow-400 text-yellow-700 px-4 py-3 rounded">
          <div className="flex items-center">
            <svg className="h-5 w-5 mr-2" fill="currentColor" viewBox="0 0 20 20">
              <path fillRule="evenodd" d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
            </svg>
            <span>Medication not found</span>
          </div>
          <button 
            onClick={() => navigate('/dashboard/stock-management')}
            className="mt-4 bg-yellow-500 hover:bg-yellow-600 text-white px-3 py-1 rounded text-sm"
          >
            Back to Stock Management
          </button>
        </div>
      </div>
    );
  }

  return (
    <main className="flex-1 bg-gray-50 p-6 min-h-screen">
      <div className="max-w-5xl mx-auto">
        <div className="mb-6">
          <button 
            onClick={() => navigate('/dashboard/stock-management')}
            className="flex items-center text-blue-600 hover:text-blue-800 transition-colors duration-200"
          >
            <svg className="w-5 h-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 19l-7-7m0 0l7-7m-7 7h18" />
            </svg>
            Back to Stock Management
          </button>
        </div>

        <div className="bg-white rounded-xl shadow-md overflow-hidden">
          <div className="p-8">
            <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-8">
              <div>
                <h1 className="text-2xl font-bold text-gray-800">Place Medication Order</h1>
                <p className="text-gray-600 mt-1">Order new stock for {medication.ingredient}</p>
              </div>
              <div className="mt-4 md:mt-0">
                <span className={`px-3 py-1 rounded-full text-sm font-medium ${
                  medication.status === "In Stock" ? "bg-green-100 text-green-800" : 
                  medication.status === "Low Stock" ? "bg-yellow-100 text-yellow-800" : 
                  "bg-red-100 text-red-800"
                }`}>
                  {medication.status}
                </span>
              </div>
            </div>

            <div className="mb-10">
              <h3 className="text-lg font-semibold text-gray-800 mb-4 pb-2 border-b border-gray-200">Medication Details</h3>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <div className="bg-gray-50 p-4 rounded-lg">
                  <p className="text-sm text-gray-500 font-medium">Code</p>
                  <p className="font-semibold mt-1">{medication.code}</p>
                </div>
                <div className="bg-gray-50 p-4 rounded-lg">
                  <p className="text-sm text-gray-500 font-medium">Ingredient</p>
                  <p className="font-semibold mt-1">{medication.ingredient}</p>
                </div>
                <div className="bg-gray-50 p-4 rounded-lg">
                  <p className="text-sm text-gray-500 font-medium">Manufacturer</p>
                  <p className="font-semibold mt-1">{medication.manufacturer}</p>
                </div>
                <div className="bg-gray-50 p-4 rounded-lg">
                  <p className="text-sm text-gray-500 font-medium">Form</p>
                  <p className="font-semibold mt-1">{medication.form}</p>
                </div>
                <div className="bg-gray-50 p-4 rounded-lg">
                  <p className="text-sm text-gray-500 font-medium">Current Stock</p>
                  <p className="font-semibold mt-1">{medication.stock} units</p>
                </div>
                <div className="bg-gray-50 p-4 rounded-lg">
                  <p className="text-sm text-gray-500 font-medium">Batch Number</p>
                  <p className="font-semibold mt-1">{medication.batchNumber}</p>
                </div>
              </div>
            </div>

            <form onSubmit={(e) => { e.preventDefault(); prepareOrderDetails(); }} className="space-y-6">
              <h3 className="text-lg font-semibold text-gray-800 mb-4 pb-2 border-b border-gray-200">Order Information</h3>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <label htmlFor="supplier" className="block text-sm font-medium text-gray-700 mb-2">
                    Supplier <span className="text-red-500">*</span>
                  </label>
                  <select
                    id="supplier"
                    className="block w-full px-4 py-2 border border-gray-300 rounded-lg shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition duration-150"
                    value={supplier}
                    onChange={(e) => setSupplier(e.target.value)}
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
                  <label htmlFor="quantity" className="block text-sm font-medium text-gray-700 mb-2">
                    Quantity <span className="text-red-500">*</span>
                  </label>
                  <div className="relative">
                    <input
                      type="number"
                      id="quantity"
                      min="1"
                      max="1000"
                      className="block w-full px-4 py-2 border border-gray-300 rounded-lg shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition duration-150"
                      value={quantity}
                      onChange={(e) => setQuantity(Math.max(1, parseInt(e.target.value) || 1))}
                      required
                    />
                    <span className="absolute right-3 top-2 text-gray-500">units</span>
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Priority <span className="text-red-500">*</span>
                  </label>
                  <div className="flex space-x-6 mt-1">
                    <label className="inline-flex items-center">
                      <input
                        type="radio"
                        className="h-5 w-5 text-blue-600 focus:ring-blue-500"
                        checked={priority === 'low'}
                        onChange={() => setPriority('low')}
                      />
                      <span className="ml-2 text-gray-700">Low Priority</span>
                    </label>
                    <label className="inline-flex items-center">
                      <input
                        type="radio"
                        className="h-5 w-5 text-blue-600 focus:ring-blue-500"
                        checked={priority === 'high'}
                        onChange={() => setPriority('high')}
                      />
                      <span className="ml-2 text-gray-700">High Priority</span>
                    </label>
                  </div>
                </div>

                <div className="md:col-span-2">
                  <label htmlFor="notes" className="block text-sm font-medium text-gray-700 mb-2">
                    Notes
                  </label>
                  <textarea
                    id="notes"
                    rows={3}
                    className="block w-full px-4 py-2 border border-gray-300 rounded-lg shadow-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition duration-150"
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder="Enter any special instructions or additional information..."
                  />
                </div>
              </div>

              {error && (
                <div className="bg-red-50 border-l-4 border-red-500 p-4">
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

              <div className="flex justify-end space-x-4 pt-6 border-t border-gray-200">
                <button
                  type="button"
                  onClick={() => navigate('/dashboard/stock-management')}
                  className="px-6 py-2 border border-gray-300 rounded-lg text-sm font-medium text-gray-700 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 transition duration-150"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-6 py-2 border border-transparent rounded-lg shadow-sm text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 transition duration-150 disabled:opacity-75 disabled:cursor-not-allowed"
                  disabled={submitting || !supplier}
                >
                  {submitting ? (
                    <span className="flex items-center justify-center">
                      <svg className="animate-spin -ml-1 mr-2 h-4 w-4 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                      </svg>
                      Processing...
                    </span>
                  ) : 'Review Order'}
                </button>
              </div>
            </form>
          </div>
        </div>
      </div>

      {/* Confirmation Dialog */}
      {showConfirmation && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-lg shadow-xl max-w-md w-full">
            <div className="p-6">
              <div className="flex items-center mb-4">
                <div className="mr-4 flex-shrink-0 flex items-center justify-center h-12 w-12 rounded-full bg-blue-100 text-blue-600">
                  <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 8h14M5 8a2 2 0 110-4h14a2 2 0 110 4M5 8v10a2 2 0 002 2h10a2 2 0 002-2V8m-9 4h4" />
                  </svg>
                </div>
                <h3 className="text-lg leading-6 font-medium text-gray-900">
                  Confirm Medication Order
                </h3>
              </div>
              
              <div className="mt-2">
                <p className="text-sm text-gray-500 mb-4">
                  Please review your order details before submitting:
                </p>

                <div className="bg-gray-50 p-4 rounded-lg mb-4">
                  <h4 className="font-medium text-gray-800 mb-2">{medication.ingredient}</h4>
                  <div className="grid grid-cols-2 gap-4 text-sm">
                    <div>
                      <p className="text-gray-500">Quantity</p>
                      <p className="font-medium">{orderDetails?.quantity} units</p>
                    </div>
                    <div>
                      <p className="text-gray-500">Supplier</p>
                      <p className="font-medium">{orderDetails?.supplier}</p>
                    </div>
                    <div>
                      <p className="text-gray-500">Priority</p>
                      <p className="font-medium capitalize">{orderDetails?.orderPriority}</p>
                    </div>
                    <div>
                      <p className="text-gray-500">Estimated Cost</p>
                      <p className="font-medium">{orderDetails?.cost}</p>
                    </div>
                    <div className="col-span-2">
                      <p className="text-gray-500">Expected Delivery</p>
                      <p className="font-medium">{orderDetails?.expectedDate}</p>
                    </div>
                    {orderDetails?.notes && (
                      <div className="col-span-2">
                        <p className="text-gray-500">Notes</p>
                        <p className="font-medium">{orderDetails.notes}</p>
                      </div>
                    )}
                  </div>
                </div>

                <p className="text-sm text-gray-500">
                  By confirming, this order will be submitted to the supplier and notifications will be sent to relevant staff.
                </p>
              </div>
            </div>
            
            <div className="bg-gray-50 px-4 py-3 sm:px-6 sm:flex sm:flex-row-reverse">
              <button
                type="button"
                className="w-full inline-flex justify-center rounded-md border border-transparent shadow-sm px-4 py-2 bg-blue-600 text-base font-medium text-white hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 sm:ml-3 sm:w-auto sm:text-sm disabled:opacity-75"
                onClick={submitOrder}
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
                ) : 'Confirm Order'}
              </button>
              <button
                type="button"
                className="mt-3 w-full inline-flex justify-center rounded-md border border-gray-300 shadow-sm px-4 py-2 bg-white text-base font-medium text-gray-700 hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 sm:mt-0 sm:ml-3 sm:w-auto sm:text-sm disabled:opacity-50"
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

export default StockOrderPage;