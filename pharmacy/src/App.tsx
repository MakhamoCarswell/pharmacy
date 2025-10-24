import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import PharmacyDashboard from './pages/PharmacyDashboard';
import Messages from './pages/Messages';
import Settings from './pages/Settings';
import Logout from './pages/Log_Out';
import Reports from './pages/Reports';
import Prescriptions from './pages/Prescriptions';
import StockManagement from './pages/Stock_Management';
import Home from './pages/home';
import PrescriptionDetails from './pages/PrescriptionsDetails';
import Login from './pages/Login';
import Stock from "./pages/stock";
import Order from './pages/Order';
import RestockGen from "./pages/RestockGenerate";
import NofifyDoctor from './pages/NofifyDoctor';
import NotifyPatient from './pages/NotifyPatient';
import BulkOrder from './pages/BulkOrder';
import BulkOrder2 from './pages/BulkOrder2';
import PlaceOrder from './pages/placedOrder';
import Pic from './pages/SendingPic';
import NotiCentre from "./pages/NotificationCentre"
import NotificationDetail from './pages/NotificationDetail';
function App() {
  return (
    <Router>
      <Routes>
        {/* Default route shows login */}
        <Route path="/" element={<Login />} />
        <Route path="pic/:id" element={<Pic />} />
        <Route path="messages" element={<Messages />} />
          <Route path="messages/:correlationId?" element={<Messages />} />
          <Route path="messages/group/:correlationId?" element={<Messages />} />
        {/* Dashboard and nested routes under /dashboard */}
        <Route path="/dashboard" element={<PharmacyDashboard />}>
          <Route index element={<Home />} />
          <Route path="home" element={<Home />} />
          <Route path="prescriptions" element={<Prescriptions />} />
          <Route path="prescriptions/details/:id" element={<PrescriptionDetails />} />
          <Route path="stock-management" element={<StockManagement />} />
          <Route path="messages" element={<Messages />} />
          <Route path="messages/:correlationId?" element={<Messages />} />
          <Route path="stock-management/expire" element={<Stock />} />
          <Route path="stock-management/restock" element={<RestockGen />} />
          <Route path="stock-management/order/:id" element={<Order />} />
          <Route path="stock-management/bulk-order" element={<BulkOrder />} />
          <Route path="stock-management/place_order" element={<PlaceOrder />} />
          <Route path="stock-management/bulk-order2" element={<BulkOrder2 />} />
          <Route path="stock-management/bulk-order2/:id" element={<BulkOrder2 />} />
          <Route path="stock-management/bulk-order/:id" element={<BulkOrder />} />
          <Route path="pic/:id" element={<Pic />} />
          <Route path="reports" element={<Reports />} />
          <Route path="settings" element={<Settings />} />
          <Route path="noti_centre" element={<NotiCentre />} />
           <Route path="noti_centre/:id" element={<NotificationDetail />} />
           <Route path="notify_doctor/:id" element={<NofifyDoctor />} />
           <Route path="notify_patient/:id" element={<NotifyPatient />} />
        </Route>

        <Route path="/logout" element={<Logout />} />
      </Routes>
    </Router>
  );
}

export default App;