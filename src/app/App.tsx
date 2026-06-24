import { Routes, Route } from 'react-router-dom';
import TopBar from './TopBar';
import Sidebar from './Sidebar';
import MethodModal from './MethodModal';
import Toast from './Toast';
import Tour from '../tour/Tour';
import DemonstrationBadge from './Badge';

import Overview from '../screens/Overview';
import PropertyExplorer from '../screens/PropertyExplorer';
import Property360Screen from '../screens/Property360Screen';
import Reconciliation from '../screens/Reconciliation';
import SelfAssessment from '../screens/SelfAssessment';
import Collection from '../screens/Collection';
import GisMap from '../screens/GisMap';
import Analytics from '../screens/Analytics';
import Reporting from '../screens/Reporting';
import Architecture from '../screens/Architecture';
import Imagery from '../screens/Imagery';

export default function App() {
  return (
    <div className="flex h-screen flex-col bg-paper text-ink">
      <TopBar />
      <div className="flex min-h-0 flex-1">
        <Sidebar />
        <main className="scroll-thin min-w-0 flex-1 overflow-y-auto">
          {/* Mobile demonstration badge (top bar hides it on small screens). */}
          <div className="border-b border-line bg-card px-4 py-2 md:hidden">
            <DemonstrationBadge />
          </div>
          <div className="mx-auto max-w-[1200px] px-4 py-6 sm:px-6 lg:px-8">
            <Routes>
              <Route path="/" element={<Overview />} />
              <Route path="/explorer" element={<PropertyExplorer />} />
              <Route path="/property/:id" element={<Property360Screen />} />
              <Route path="/reconciliation" element={<Reconciliation />} />
              <Route path="/self-assessment" element={<SelfAssessment />} />
              <Route path="/collection" element={<Collection />} />
              <Route path="/gis" element={<GisMap />} />
              <Route path="/analytics" element={<Analytics />} />
              <Route path="/reporting" element={<Reporting />} />
              <Route path="/architecture" element={<Architecture />} />
              <Route path="/imagery" element={<Imagery />} />
            </Routes>
          </div>
        </main>
      </div>
      <MethodModal />
      <Tour />
      <Toast />
    </div>
  );
}
