'use client';

import { use } from 'react';
import { RestaurantDetailPage } from '@/components/ditora/restaurant-pages';

export default function RestaurantDetailRoute({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  return <RestaurantDetailPage restaurantId={id} />;
}
