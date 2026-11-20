import { VerificationReview } from '@/components/account/admin-verification';
import { AdminPerformancePanel } from '@/components/developer/performance';

export default function Page({ params }) {
  return <><VerificationReview role="developer" id={params.id}/><AdminPerformancePanel key={params.id} id={params.id}/></>;
}
