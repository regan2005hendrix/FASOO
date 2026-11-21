import HomePageClient from '@/components/home/HomePageClient';
import { getHomepageContent } from '@/lib/homepage-content';

export const revalidate = 30;

export default async function HomePage() {
  const initialContent = await getHomepageContent();
  return <HomePageClient initialContent={initialContent} />;
}
