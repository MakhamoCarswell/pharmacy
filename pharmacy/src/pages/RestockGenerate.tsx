import { useState, useEffect } from 'react';
import axios from 'axios';
import { saveAs } from 'file-saver';
import * as XLSX from 'xlsx';
import { PDFDocument, StandardFonts, rgb } from 'pdf-lib';
import {
  FaFilePdf,
  FaFileExcel,
  FaFileCsv,
  FaSearch,
 
  FaChevronDown,
  FaChevronUp,
  FaPrint,
  FaEnvelope,
  FaDownload
} from 'react-icons/fa';
import type { Medication, Stock } from '../types/Pharmacy';

const RestockGenerate = () => {
  const [reportCriteria, setReportCriteria] = useState({
    lowStock: true,
    criticalStock: true,
    allMedications: false
  });
  const [dateRange, setDateRange] = useState({
    from: '',
    to: ''
  });
  const [format, setFormat] = useState('PDF');
  const [recipient, setRecipient] = useState('');
  const [stocks, setStocks] = useState<Stock[]>([]);
  const [medications, setMedications] = useState<Medication[]>([]);
  const [loading, setLoading] = useState(false);
  const [expandedSection, setExpandedSection] = useState<string | null>('criteria');
  const [searchTerm, setSearchTerm] = useState('');

  // Fetch data from APIs
  useEffect(() => {
    const API_BASE_URL = import.meta.env.VITE_SERVER_URL || 'http://localhost:5000';
    const fetchData = async () => {
      try {
        setLoading(true);
        const [stocksRes, medicationsRes] = await Promise.all([
          axios.get(`${API_BASE_URL}/api/stock/`),
          axios.get(`${API_BASE_URL}/api/medication/`)
        ]);
        setStocks(stocksRes.data as Stock[]);
        setMedications(medicationsRes.data as Medication[]);
      } catch (error) {
        console.error('Error fetching data:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, []);

  // Combine stock and medication data
  const getCombinedData = () => {
    return stocks.map(stock => {
      const medication = medications.find(m => m.medicationId === stock.medicationId) || ({} as Medication);
      return {
        ...stock,
        medicationName: medication.code || 'Unknown',
        manufacturer: medication.manufacturer || 'Unknown',
        form: medication.form || 'Unknown',
        ingredient: medication.ingredient || 'Unknown',
        status: getStockStatus(stock.quantity)
      };
    });
  };

  const getStockStatus = (quantity: number) => {
    if (quantity < 5) return 'Critical';
    if (quantity < 10) return 'Low';
    return 'Adequate';
  };

  // Filter data based on selected criteria
  const getFilteredData = () => {
    let data = getCombinedData();

    // Apply search filter
    if (searchTerm) {
      const term = searchTerm.toLowerCase();
      data = data.filter(item => 
        item.medicationName.toLowerCase().includes(term) ||
        item.ingredient.toLowerCase().includes(term) ||
        item.manufacturer.toLowerCase().includes(term) ||
        item.batchNumber.toLowerCase().includes(term))
    }

    // Apply date range filter if specified
    if (dateRange.from) {
      const fromDate = new Date(dateRange.from);
      data = data.filter(item => new Date(item.createdDate) >= fromDate);
    }
    if (dateRange.to) {
      const toDate = new Date(dateRange.to);
      data = data.filter(item => new Date(item.createdDate) <= toDate);
    }

    // Apply stock status filters
    if (reportCriteria.criticalStock && !reportCriteria.allMedications) {
      data = data.filter(item => getStockStatus(item.quantity) === 'Critical');
    }
    if (reportCriteria.lowStock && !reportCriteria.allMedications) {
      data = data.filter(item => getStockStatus(item.quantity) === 'Low');
    }

    return data;
  };

  const toggleSection = (section: string) => {
    setExpandedSection(expandedSection === section ? null : section);
  };

  // Generate PDF report
  const generatePDF = async () => {
    const data = getFilteredData();
    if (data.length === 0) {
      alert('No data to generate report');
      return;
    }

    try {
      setLoading(true);
      const pdfDoc = await PDFDocument.create();
      const page = pdfDoc.addPage([600, 800]);
      const { height } = page.getSize();
      const font = await pdfDoc.embedFont(StandardFonts.Helvetica);
      
      // Add title
      page.drawText('Pharmacy Restock Report', {
        x: 50,
        y: height - 50,
        size: 20,
        font,
        color: rgb(0, 0, 0),
      });
      
      // Add report details
      let currentY = height - 80;
      
      // Add date range if specified
      if (dateRange.from || dateRange.to) {
        page.drawText(`Date Range: ${dateRange.from || 'Start'} to ${dateRange.to || 'End'}`, {
          x: 50,
          y: currentY,
          size: 12,
          font,
          color: rgb(0, 0, 0),
        });
        currentY -= 20;
      }
      
      // Add report criteria
      let criteriaText = 'Criteria: ';
      if (reportCriteria.lowStock) criteriaText += 'Low Stock, ';
      if (reportCriteria.criticalStock) criteriaText += 'Critical Stock, ';
      if (reportCriteria.allMedications) criteriaText += 'All Medications';
      
      page.drawText(criteriaText, {
        x: 50,
        y: currentY,
        size: 12,
        font,
        color: rgb(0, 0, 0),
      });
      currentY -= 30;
      
      // Add table headers
      const headers = ['Medication', 'Ingredient', 'Batch', 'Qty', 'Status', 'Expiry'];
      const columnWidths = [120, 120, 80, 40, 80, 80];
      const headerY = currentY;
      
      headers.forEach((header, i) => {
        page.drawText(header, {
          x: 50 + (i > 0 ? columnWidths.slice(0, i).reduce((a, b) => a + b, 0) : 0),
          y: headerY,
          size: 12,
          font,
          color: rgb(0, 0, 0),
        });
      });
      
      // Add divider line
      page.drawLine({
        start: { x: 50, y: headerY - 10 },
        end: { x: 550, y: headerY - 10 },
        thickness: 1,
        color: rgb(0, 0, 0),
      });
      
      // Add table rows
      let currentRowY = headerY - 25;
      data.forEach((item) => {
        if (currentRowY < 50) {
          // Add new page if we run out of space
          currentRowY = height - 50;
          page.drawText('Continued...', {
            x: 50,
            y: currentRowY,
            size: 12,
            font,
            color: rgb(0, 0, 0),
          });
          currentRowY -= 20;
        }
        
        const rowData = [
          item.medicationName,
          item.ingredient,
          item.batchNumber,
          item.quantity.toString(),
          item.status,
          new Date(item.expiryDate).toLocaleDateString()
        ];
        
        rowData.forEach((cell, i) => {
          page.drawText(cell, {
            x: 50 + (i > 0 ? columnWidths.slice(0, i).reduce((a, b) => a + b, 0) : 0),
            y: currentRowY,
            size: 10,
            font,
            color: rgb(0, 0, 0),
          });
        });
        
        currentRowY -= 20;
      });
      
      // Add footer
      page.drawText(`Generated on: ${new Date().toLocaleDateString()}`, {
        x: 50,
        y: 30,
        size: 10,
        font,
        color: rgb(0, 0, 0),
      });
      
      const pdfBytes = await pdfDoc.save();
      const blob = new Blob([pdfBytes], { type: 'application/pdf' });
      saveAs(blob, `Restock_Report_${new Date().toISOString().slice(0,10)}.pdf`);
    } catch (error) {
      console.error('Error generating PDF:', error);
      alert('Failed to generate PDF');
    } finally {
      setLoading(false);
    }
  };

  // Generate CSV report
  const generateCSV = () => {
    const data = getFilteredData();
    if (data.length === 0) {
      alert('No data to generate report');
      return;
    }

    try {
      setLoading(true);
      let csvContent = "data:text/csv;charset=utf-8,";
      
      // Add headers
      csvContent += "Medication,Ingredient,Manufacturer,Batch,Quantity,Status,Expiry Date\n";
      
      // Add data rows
      data.forEach(item => {
        const row = [
          `"${item.medicationName}"`,
          `"${item.ingredient}"`,
          `"${item.manufacturer}"`,
          `"${item.batchNumber}"`,
          item.quantity,
          item.status,
          new Date(item.expiryDate).toLocaleDateString()
        ].join(",");
        csvContent += row + "\n";
      });
      
      const encodedUri = encodeURI(csvContent);
      const link = document.createElement("a");
      link.setAttribute("href", encodedUri);
      link.setAttribute("download", `Restock_Report_${new Date().toISOString().slice(0,10)}.csv`);
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    } catch (error) {
      console.error('Error generating CSV:', error);
      alert('Failed to generate CSV');
    } finally {
      setLoading(false);
    }
  };

  // Generate Excel report
  const generateExcel = () => {
    const data = getFilteredData();
    if (data.length === 0) {
      alert('No data to generate report');
      return;
    }

    try {
      setLoading(true);
      // Prepare worksheet data
      const wsData = [
        ["Medication", "Ingredient", "Manufacturer", "Batch", "Quantity", "Status", "Expiry Date"],
        ...data.map(item => [
          item.medicationName,
          item.ingredient,
          item.manufacturer,
          item.batchNumber,
          item.quantity,
          item.status,
          new Date(item.expiryDate).toLocaleDateString()
        ])
      ];
      
      const ws = XLSX.utils.aoa_to_sheet(wsData);
      const wb = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(wb, ws, "Restock Report");
      
      // Generate Excel file
      XLSX.writeFile(wb, `Restock_Report_${new Date().toISOString().slice(0,10)}.xlsx`);
    } catch (error) {
      console.error('Error generating Excel:', error);
      alert('Failed to generate Excel');
    } finally {
      setLoading(false);
    }
  };

  // Handle report generation
  const handleGenerate = () => {
    if (!format) {
      alert('Please select a report format');
      return;
    }
    
    switch (format) {
      case 'PDF':
        generatePDF();
        break;
      case 'CSV':
        generateCSV();
        break;
      case 'Excel':
        generateExcel();
        break;
      default:
        break;
    }
  };

  // Handle criteria checkbox changes
  const handleCriteriaChange = (criteria: keyof typeof reportCriteria) => {
    setReportCriteria(prev => ({
      ...prev,
      [criteria]: !prev[criteria]
    }));
  };

  const filteredData = getFilteredData();

  return (
    <div className="bg-white dark:bg-gray-800 rounded-lg shadow overflow-hidden  mx-auto">
      <div className="px-6 py-4 border-b border-gray-200 dark:border-gray-700">
        <h1 className="text-2xl font-bold text-gray-800 dark:text-white">Generate Restock Report</h1>
      </div>

      {/* Search and filter UI */}
      <div className="px-6 py-4 border-b border-gray-200 dark:border-gray-700">
        <div className="relative mb-4">
          <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
            <FaSearch className="h-5 w-5 text-gray-400 dark:text-gray-500" />
          </div>
          <input
            type="text"
            className="block w-full pl-10 pr-3 py-2 border border-gray-300 dark:border-gray-600 rounded-md shadow-sm focus:outline-none focus:ring-blue-500 focus:border-blue-500 sm:text-sm bg-white dark:bg-gray-700 text-gray-700 dark:text-gray-300"
            placeholder="Search medications..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>

        {/* Expandable sections */}
        <div className="space-y-4">
          {/* Criteria Section */}
          <div className="border border-gray-200 dark:border-gray-700 rounded-lg overflow-hidden">
            <button
              className="w-full px-4 py-3 text-left font-medium flex justify-between items-center bg-gray-50 dark:bg-gray-700 hover:bg-gray-100 dark:hover:bg-gray-600"
              onClick={() => toggleSection('criteria')}
            >
              <span>Report Criteria</span>
              {expandedSection === 'criteria' ? <FaChevronUp /> : <FaChevronDown />}
            </button>
            {expandedSection === 'criteria' && (
              <div className="p-4 space-y-3">
                <div className="flex items-center">
                  <input
                    type="checkbox"
                    id="criticalStock"
                    checked={reportCriteria.criticalStock}
                    onChange={() => handleCriteriaChange('criticalStock')}
                    className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded dark:bg-gray-600 dark:border-gray-500"
                  />
                  <label htmlFor="criticalStock" className="ml-2 block text-sm text-gray-700 dark:text-gray-300">
                    Critical Stock (≤5 units)
                  </label>
                </div>
                <div className="flex items-center">
                  <input
                    type="checkbox"
                    id="lowStock"
                    checked={reportCriteria.lowStock}
                    onChange={() => handleCriteriaChange('lowStock')}
                    className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded dark:bg-gray-600 dark:border-gray-500"
                  />
                  <label htmlFor="lowStock" className="ml-2 block text-sm text-gray-700 dark:text-gray-300">
                    Low Stock (6-10 units)
                  </label>
                </div>
                <div className="flex items-center">
                  <input
                    type="checkbox"
                    id="allMedications"
                    checked={reportCriteria.allMedications}
                    onChange={() => handleCriteriaChange('allMedications')}
                    className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded dark:bg-gray-600 dark:border-gray-500"
                  />
                  <label htmlFor="allMedications" className="ml-2 block text-sm text-gray-700 dark:text-gray-300">
                    All Medications
                  </label>
                </div>
              </div>
            )}
          </div>

          {/* Date Range Section */}
          <div className="border border-gray-200 dark:border-gray-700 rounded-lg overflow-hidden">
            <button
              className="w-full px-4 py-3 text-left font-medium flex justify-between items-center bg-gray-50 dark:bg-gray-700 hover:bg-gray-100 dark:hover:bg-gray-600"
              onClick={() => toggleSection('dateRange')}
            >
              <span>Date Range</span>
              {expandedSection === 'dateRange' ? <FaChevronUp /> : <FaChevronDown />}
            </button>
            {expandedSection === 'dateRange' && (
              <div className="p-4 grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="fromDate" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                    From Date
                  </label>
                  <input
                    type="date"
                    id="fromDate"
                    value={dateRange.from}
                    onChange={(e) => setDateRange({...dateRange, from: e.target.value})}
                    className="block w-full rounded-md border-gray-300 dark:border-gray-600 shadow-sm focus:border-blue-500 focus:ring-blue-500 sm:text-sm bg-white dark:bg-gray-700"
                  />
                </div>
                <div>
                  <label htmlFor="toDate" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                    To Date
                  </label>
                  <input
                    type="date"
                    id="toDate"
                    value={dateRange.to}
                    onChange={(e) => setDateRange({...dateRange, to: e.target.value})}
                    className="block w-full rounded-md border-gray-300 dark:border-gray-600 shadow-sm focus:border-blue-500 focus:ring-blue-500 sm:text-sm bg-white dark:bg-gray-700"
                  />
                </div>
              </div>
            )}
          </div>

          {/* Format Section */}
          <div className="border border-gray-200 dark:border-gray-700 rounded-lg overflow-hidden">
            <button
              className="w-full px-4 py-3 text-left font-medium flex justify-between items-center bg-gray-50 dark:bg-gray-700 hover:bg-gray-100 dark:hover:bg-gray-600"
              onClick={() => toggleSection('format')}
            >
              <span>Output Format</span>
              {expandedSection === 'format' ? <FaChevronUp /> : <FaChevronDown />}
            </button>
            {expandedSection === 'format' && (
              <div className="p-4 space-y-3">
                <div className="flex items-center">
                  <input
                    type="radio"
                    id="pdf"
                    name="format"
                    value="PDF"
                    checked={format === 'PDF'}
                    onChange={() => setFormat('PDF')}
                    className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 dark:border-gray-600"
                  />
                  <label htmlFor="pdf" className="ml-2 block text-sm text-gray-700 dark:text-gray-300 flex items-center">
                    <FaFilePdf className="mr-2 text-red-500" /> PDF Document
                  </label>
                </div>
                <div className="flex items-center">
                  <input
                    type="radio"
                    id="excel"
                    name="format"
                    value="Excel"
                    checked={format === 'Excel'}
                    onChange={() => setFormat('Excel')}
                    className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 dark:border-gray-600"
                  />
                  <label htmlFor="excel" className="ml-2 block text-sm text-gray-700 dark:text-gray-300 flex items-center">
                    <FaFileExcel className="mr-2 text-green-600" /> Excel Spreadsheet
                  </label>
                </div>
                <div className="flex items-center">
                  <input
                    type="radio"
                    id="csv"
                    name="format"
                    value="CSV"
                    checked={format === 'CSV'}
                    onChange={() => setFormat('CSV')}
                    className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 dark:border-gray-600"
                  />
                  <label htmlFor="csv" className="ml-2 block text-sm text-gray-700 dark:text-gray-300 flex items-center">
                    <FaFileCsv className="mr-2 text-blue-500" /> CSV File
                  </label>
                </div>
              </div>
            )}
          </div>

          {/* Recipient Section */}
          <div className="border border-gray-200 dark:border-gray-700 rounded-lg overflow-hidden">
            <button
              className="w-full px-4 py-3 text-left font-medium flex justify-between items-center bg-gray-50 dark:bg-gray-700 hover:bg-gray-100 dark:hover:bg-gray-600"
              onClick={() => toggleSection('recipient')}
            >
              <span>Recipient</span>
              {expandedSection === 'recipient' ? <FaChevronUp /> : <FaChevronDown />}
            </button>
            {expandedSection === 'recipient' && (
              <div className="p-4">
                <label htmlFor="recipient" className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  Email or Name (optional)
                </label>
                <input
                  type="text"
                  id="recipient"
                  value={recipient}
                  onChange={(e) => setRecipient(e.target.value)}
                  className="block w-full rounded-md border-gray-300 dark:border-gray-600 shadow-sm focus:border-blue-500 focus:ring-blue-500 sm:text-sm bg-white dark:bg-gray-700"
                  placeholder="Enter recipient email or name"
                />
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Preview and Actions */}
      <div className="px-6 py-4">
        <div className="flex justify-between items-center mb-4">
          <h2 className="text-lg font-medium text-gray-800 dark:text-white">
            Preview ({filteredData.length} items)
          </h2>
          <div className="flex space-x-2">
            <button
              onClick={() => {
                setReportCriteria({
                  lowStock: true,
                  criticalStock: true,
                  allMedications: false
                });
                setDateRange({ from: '', to: '' });
                setSearchTerm('');
              }}
              className="px-3 py-1 border border-gray-300 dark:border-gray-600 rounded-md text-sm font-medium text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700"
            >
              Reset Filters
            </button>
          </div>
        </div>

        {/* Preview Table */}
        <div className="overflow-x-auto mb-6">
          <table className="min-w-full divide-y divide-gray-200 dark:divide-gray-700">
            <thead className="bg-gray-50 dark:bg-gray-700">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">Medication</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">Batch</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">Quantity</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">Status</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 dark:text-gray-300 uppercase tracking-wider">Expiry</th>
              </tr>
            </thead>
            <tbody className="bg-white dark:bg-gray-800 divide-y divide-gray-200 dark:divide-gray-700">
              {filteredData.length > 0 ? (
                filteredData.slice(0, 5).map((item, index) => (
                  <tr key={index} className="hover:bg-gray-50 dark:hover:bg-gray-700">
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="text-sm font-medium text-gray-900 dark:text-white">{item.medicationName}</div>
                      <div className="text-sm text-gray-500 dark:text-gray-400">{item.ingredient}</div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 dark:text-gray-400">
                      {item.batchNumber}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900 dark:text-white">
                      {item.quantity}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span className={`px-2 inline-flex text-xs leading-5 font-semibold rounded-full ${
                        item.status === 'Critical' ? 'bg-red-100 text-red-800 dark:bg-red-900/30 dark:text-red-300' :
                        item.status === 'Low' ? 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900/30 dark:text-yellow-300' :
                        'bg-green-100 text-green-800 dark:bg-green-900/30 dark:text-green-300'
                      }`}>
                        {item.status}
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 dark:text-gray-400">
                      {new Date(item.expiryDate).toLocaleDateString()}
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={5} className="px-6 py-4 text-center text-sm text-gray-500 dark:text-gray-400">
                    No medications match your current filters
                  </td>
                </tr>
              )}
              {filteredData.length > 5 && (
                <tr>
                  <td colSpan={5} className="px-6 py-4 text-center text-sm text-gray-500 dark:text-gray-400">
                    + {filteredData.length - 5} more items will be included in the report
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {/* Action Buttons */}
        <div className="flex flex-col sm:flex-row justify-end space-y-3 sm:space-y-0 sm:space-x-3">
          <button
            onClick={() => window.print()}
            className="inline-flex items-center px-4 py-2 border border-gray-300 dark:border-gray-600 rounded-md shadow-sm text-sm font-medium text-gray-700 dark:text-gray-300 bg-white dark:bg-gray-700 hover:bg-gray-50 dark:hover:bg-gray-600 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500"
          >
            <FaPrint className="mr-2" /> Print Preview
          </button>
          {recipient && (
            <button
              onClick={() => alert('Email functionality would be implemented here')}
              className="inline-flex items-center px-4 py-2 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-indigo-600 hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500"
            >
              <FaEnvelope className="mr-2" /> Email Report
            </button>
          )}
          <button
            onClick={handleGenerate}
            disabled={loading || filteredData.length === 0}
            className="inline-flex items-center px-4 py-2 border border-transparent rounded-md shadow-sm text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 disabled:opacity-50"
          >
            {loading ? (
              'Generating...'
            ) : (
              <>
                <FaDownload className="mr-2" /> Generate {format} Report
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
};

export default RestockGenerate;