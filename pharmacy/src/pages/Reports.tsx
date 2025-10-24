import React, { useEffect, useState } from 'react';
import { useApi } from '../../lib/useApi';
import {
  Chart as ChartJS,
  BarElement,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Title,
  Tooltip,
  Legend,
} from 'chart.js';
import jsPDF from 'jspdf';
import html2canvas from 'html2canvas';
import { Bar, Line } from 'react-chartjs-2';

ChartJS.register(
  BarElement,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Title,
  Tooltip,
  Legend
);

type Medication = {
  medicationId: string;
  ingredient: string;
  batchNo: string;
  expiryDate: string;
  quantity: number;
};

type ExpiredMedication = Medication & {
  daysLeft: number;
};


const Reports: React.FC = () => {
  const api = useApi;
  const [medications, setMedications] = useState<ExpiredMedication[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [prescriptionSummary, setPrescriptionSummary] = useState({
    total: 0,
    pending: 0,
    completed: 0,
  });
  const [stockSummary, setStockSummary] = useState({ currentStock: 0, lowStock: 0 });
  const [compliance, setCompliance] = useState(100);
  const [stockLevelsOverTime, setStockLevelsOverTime] = useState<any>(null);
  const [_, setMedicationIngredients] = useState<Record<string, string>>({});
  const [topMedications, setTopMedications] = useState<any>(null);
  const [fromDate, setFromDate] = useState<string>('');
  const [toDate, setToDate] = useState<string>('');

  useEffect(() => {
    const fetchData = async () => {
      setLoading(true);
      setError(null);
      try {
        const [medDisRes, stockRes, medInfoRes] = await Promise.all([
          fetch(`${api}/api/med-dis`),
          fetch(`${api}/api/stock`),
          fetch(`${api}/api/medication`),
        ]);

        if (!medDisRes.ok || !stockRes.ok || !medInfoRes.ok) {
          throw new Error('Failed to fetch medication, stock, or med info data');
        }

        const medDisData = await medDisRes.json();
        const stockData = await stockRes.json();
        const medInfoData = await medInfoRes.json();

        const parseDate = (dateStr: string) => (dateStr ? new Date(dateStr) : null);

        const from = fromDate ? new Date(fromDate) : null;
        const to = toDate ? new Date(toDate) : null;


        const filteredMedDis = medDisData.filter((p: any) => {
          const created = parseDate(p.createdDate);
          if (!created) return false; 
          if (from && created < from) return false;
          if (to && created > to) return false;
          return true;
        });

        // Filter stockData by 'createdDate' within range for stock levels over time & others
        const filteredStock = stockData.filter((s: any) => {
          const created = parseDate(s.createdDate);
          if (!created) return false;
          if (from && created < from) return false;
          if (to && created > to) return false;
          return true;
        });

        // Filter prescriptions (activePrescriptions) with date range on createdDate too
        const activePrescriptions = filteredMedDis.filter((p: any) => p.isActive === 1);

        // Summaries
        const total = activePrescriptions.length;
        const pending = activePrescriptions.filter(
          (p: any) => p.status === 'in-progress' || p.status === 'preparation'
        ).length;
        const completed = activePrescriptions.filter((p: any) => p.status === 'completed').length;
        setPrescriptionSummary({ total, pending, completed });

        const currentStock = filteredStock
          .filter((s: any) => s.status === 'available' && s.isActive === 1)
          .reduce((sum: number, s: any) => sum + s.quantity, 0);

        const lowStockThreshold = 20;
        const lowStock = filteredStock.filter(
          (s: any) => s.status === 'available' && s.isActive === 1 && s.quantity < lowStockThreshold
        ).length;

        setStockSummary({ currentStock, lowStock });

        const totalPrescriptions = activePrescriptions.length;
        const completedPrescriptions = activePrescriptions.filter((p: any) => p.status === 'completed').length;

        const compliancePercentage = totalPrescriptions > 0
          ? Math.round((completedPrescriptions / totalPrescriptions) * 100)
          : 100;

        setCompliance(compliancePercentage);

        const today = new Date();

        // Dispensed totals for filtered medDisData
        const dispensedTotals = filteredMedDis.reduce((acc: Record<string, number>, disp: any) => {
          acc[disp.medicationId] = (acc[disp.medicationId] || 0) + disp.quantity;
          return acc;
        }, {});

        const mergedData: ExpiredMedication[] = filteredStock
          .filter((stock: any) => stock.status === 'available' && stock.isActive === 1)
          .map((stock: any) => {
            const medication = medInfoData.find(
              (m: any) => m.medicationId === stock.medicationId
            );

            const expiry = stock.expiryDate ? new Date(stock.expiryDate) : null;
            const daysLeft = expiry
              ? Math.ceil((expiry.getTime() - today.getTime()) / (1000 * 60 * 60 * 24))
              : NaN;

            const dispensedQty = dispensedTotals[stock.medicationId] || 0;
            const availableQuantity = (stock.quantity || 0) - dispensedQty;

            return {
              medicationId: stock.medicationId,
              ingredient: medication?.ingredient || 'Unknown medication',
              batchNo: stock.batchNumber || 'N/A',
              expiryDate: stock.expiryDate || '',
              quantity: availableQuantity > 0 ? availableQuantity : 0,
              daysLeft,
            };
          });

        setMedications(mergedData);

        // Create stock levels chart data by month for filteredStock
        const monthlyStock: Record<string, number> = {};
        filteredStock.forEach((stock: any) => {
          if (stock.status === 'available' && stock.isActive === 1 && stock.createdDate) {
            const date = new Date(stock.createdDate);
            const month = date.toLocaleString('default', { month: 'short' });
            monthlyStock[month] = (monthlyStock[month] || 0) + stock.quantity;
          }
        });

        const monthOrder = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
        const labels = monthOrder.filter(month => month in monthlyStock);
        const data = labels.map(month => monthlyStock[month]);

        setStockLevelsOverTime({
          labels,
          datasets: [
            {
              label: 'Quantity',
              data,
              fill: false,
              borderColor: 'black',
              tension: 0.3,
              pointBackgroundColor: 'black',
            },
          ],
        });

        const ingredientMap: Record<string, string> = {};
        medInfoData.forEach((med: any) => {
          ingredientMap[med.medicationId] = med.ingredient || 'Unknown medication';
        });
        setMedicationIngredients(ingredientMap);

        // Calculate top 5 prescribed medications by original stock quantity (filteredStock)
        const stockMap: Record<string, number> = {};
        filteredStock
          .filter((s: any) => s.status === 'available' && s.isActive === 1)
          .forEach((s: any) => {
            stockMap[s.medicationId] = (stockMap[s.medicationId] || 0) + s.quantity;
          });

        const sortedTop = Object.entries(stockMap)
          .map(([medicationId, quantity]) => ({
            ingredient: ingredientMap[medicationId] || 'Unknown medication',
            quantity,
          }))
          .sort((a, b) => b.quantity - a.quantity)
          .slice(0, 5);

        setTopMedications({
          labels: sortedTop.map((item) => item.ingredient),
          datasets: [
            {
              label: 'Quantity',
              data: sortedTop.map((item) => item.quantity),
              backgroundColor: 'rgba(54, 162, 235, 0.6)',
              borderColor: 'rgba(54, 162, 235, 1)',
              borderWidth: 1,
            },
          ],
        });

      } catch (err: any) {
        setError(err.message || 'Unknown error');
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, [api, fromDate, toDate]); 

const generatePDF = () => {
  const input = document.getElementById('report-content');
  if (!input) {
    alert('No content to export');
    return;
  }

  input.classList.add('pdf-safe-colors');

  const originalOverflow = input.style.overflow;
  const originalHeight = input.style.height;
  const originalMaxHeight = input.style.maxHeight;

  input.style.overflow = 'visible';
  input.style.height = 'auto';
  input.style.maxHeight = 'none';

  html2canvas(input, { scale: 2 })
    .then((canvas) => {
      const pdf = new jsPDF('p', 'mm', 'a4');
      const pdfWidth = pdf.internal.pageSize.getWidth();
      const pdfHeight = pdf.internal.pageSize.getHeight();

      const margin = 10; 
      const verticalGap = 8; 

      const usableWidth = pdfWidth - 2 * margin;
      const usableHeight = pdfHeight - 2 * margin;

      const canvasWidth = canvas.width;
      const canvasHeight = canvas.height;

      const scaleFactor = usableWidth / canvasWidth;

      const pageContentHeightPx = (usableHeight - verticalGap) / scaleFactor;

      let position = 0;

      while (position < canvasHeight) {
        const sliceHeightPx = Math.min(pageContentHeightPx, canvasHeight - position);
        const pageCanvas = document.createElement('canvas');
        pageCanvas.width = canvasWidth;
        pageCanvas.height = sliceHeightPx;

        const ctx = pageCanvas.getContext('2d');
        if (!ctx) break;

        ctx.drawImage(
          canvas,
          0,
          position,
          canvasWidth,
          sliceHeightPx,
          0,
          0,
          canvasWidth,
          sliceHeightPx
        );

        const img = pageCanvas.toDataURL('image/png');
        if (position > 0) {
          pdf.addPage();
        }

        const imgHeight = sliceHeightPx * scaleFactor;

        pdf.addImage(img, 'PNG', margin, margin, usableWidth, imgHeight);

        position += sliceHeightPx;
      }

      pdf.save('report.pdf');
    })
    .catch((err) => {
      console.error('html2canvas error:', err);
      alert('Failed to generate PDF: ' + err.message);
    })
    .finally(() => {
      input.style.overflow = originalOverflow;
      input.style.height = originalHeight;
      input.style.maxHeight = originalMaxHeight;

      input.classList.remove('pdf-safe-colors');
    });
};



  return (
         <div
        id="report-content"
        className="min-h-screen p-6 font-sans text-sm"
        style={{ backgroundColor: '#fff', color: '#000' }}
      >


      <div className="flex justify-between items-center mb-6">
        <h2 className="text-lg font-semibold">Reports</h2>
       <button
        onClick={generatePDF}
        className="bg-red-600 text-white px-3 py-1 rounded hover:bg-red-700 transition"
      >
        📄 PDF
      </button>

      </div>

      <div className="flex gap-4 mb-6 items-center">
        <label>Date Range : From</label>
        <input
          type="date"
          className="border px-2 py-1 rounded"
          value={fromDate}
          onChange={(e) => setFromDate(e.target.value)}
        />
        <label>To</label>
        <input
          type="date"
          className="border px-2 py-1 rounded"
          value={toDate}
          onChange={(e) => setToDate(e.target.value)}
        />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
        <div className="bg-white rounded shadow p-4">
          <h3 className="font-medium text-center mb-2 text-sm">Medication Stock Levels Over Time</h3>
          <div className="h-48 flex items-center justify-center text-gray-400 text-xs border border-dashed">
            <div className="h-48 w-full">
              {stockLevelsOverTime ? (
                <Line
                  data={stockLevelsOverTime}
                  options={{
                    maintainAspectRatio: false,
                    scales: {
                      y: {
                        title: {
                          display: true,
                          text: 'Quantity',
                          color: 'red',
                          font: { weight: 'bold', size: 14 },
                        },
                      },
                      x: {
                        title: {
                          display: true,
                          text: 'Months',
                          color: 'teal',
                          font: { weight: 'bold', size: 14 },
                        },
                      },
                    },
                  }}
                />
              ) : (
                <p>Loading chart...</p>
              )}
            </div>
          </div>
        </div>

        <div className="bg-white rounded shadow p-4">
          <h3 className="font-medium text-center mb-2 text-sm">Top 5 Prescribed Medication</h3>
          <div className="h-48 flex items-center justify-center text-gray-400 text-xs border border-dashed">
            {topMedications ? (
              <Bar data={topMedications} options={{ maintainAspectRatio: false }} />
            ) : (
              <p>Loading...</p>
            )}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
        <div>
          <h4 className="font-medium mb-2">STOCK QUANTITY</h4>
          <p>Current Stock : <strong>{stockSummary.currentStock.toLocaleString()}</strong></p>
          <p>Low Stock : <strong>{stockSummary.lowStock}</strong></p>
        </div>

        <div>
          <h4 className="font-medium mb-2">PRESCRIPTIONS</h4>
          <p>Total Prescriptions : <strong>{prescriptionSummary.total}</strong></p>
          <p>Pending Prescriptions : <strong>{prescriptionSummary.pending}</strong></p>
          <p>Completed Prescriptions : <strong>{prescriptionSummary.completed}</strong></p>
        </div>

        <div>
          <h4 className="font-medium mb-2">COMPLIANCE</h4>
          <div className="bg-blue-100 text-blue-800 px-3 py-2 rounded shadow inline-block">
            {compliance}%
          </div>
        </div>
      </div>

      <div className="overflow-x-auto">
        {loading ? (
          <p>Loading...</p>
        ) : error ? (
          <p className="text-red-600">{error}</p>
        ) : medications.length === 0 ? (
          <p>No medication found.</p>
        ) : (
          <table className="min-w-full text-left border border-gray-300 text-sm">
            <thead className="bg-gray-100">
              <tr>
                <th className="border px-3 py-2">Medication Name</th>
                <th className="border px-3 py-2">Batch No.</th>
                <th className="border px-3 py-2">Expiry Date</th>
                <th className="border px-3 py-2">Quantity</th>
                <th className="border px-3 py-2">Days Left</th>
              </tr>
            </thead>
            <tbody>
              {medications.map((med, idx) => (
                <tr key={idx}>
                  <td className="border px-3 py-2">{med.ingredient}</td>
                  <td className="border px-3 py-2">{med.batchNo}</td>
                  <td className="border px-3 py-2">
                    {new Date(med.expiryDate).toLocaleDateString()}
                  </td>
                  <td className="border px-3 py-2">{med.quantity}</td>
                  <td className="border px-3 py-2">{med.daysLeft}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
};

export default Reports;
