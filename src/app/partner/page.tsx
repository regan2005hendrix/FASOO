import { InformationPage } from '@/components/information/InformationPage';
import { informationMetadata } from '@/lib/informationPages';

export const generateMetadata = () => informationMetadata('partner');

export default function Page() {
  return <InformationPage pageKey="partner" />;
}
