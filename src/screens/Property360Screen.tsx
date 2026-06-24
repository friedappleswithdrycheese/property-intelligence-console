import { useParams, useNavigate } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { useDataset } from '../state/useDataset';
import { Property360 } from '../components/Property360';
import { GhostButton } from '../components/primitives';

export default function Property360Screen() {
  const { id } = useParams();
  const { byId } = useDataset();
  const navigate = useNavigate();
  const property = id ? byId.get(id) : undefined;

  if (!property) {
    return (
      <div className="rounded-card border border-line bg-card p-8 text-center">
        <p className="text-sm text-muted">Property not found.</p>
        <button onClick={() => navigate('/explorer')} className="mt-3 text-sm font-semibold text-teal2">
          Back to Property Explorer
        </button>
      </div>
    );
  }

  return (
    <div>
      <div className="mb-4">
        <GhostButton onClick={() => navigate(-1)}>
          <ArrowLeft className="h-4 w-4" /> Back
        </GhostButton>
      </div>
      <Property360 property={property} />
    </div>
  );
}
