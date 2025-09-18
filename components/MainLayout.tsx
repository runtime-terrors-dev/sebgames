'use client';

import { useState } from 'react';
import Sidebar from './Sidebar';
import CategoryTabs from './CategoryTabs';
import GameGrid from './GameGrid';

export default function MainLayout() {
  const [activeTab, setActiveTab] = useState('trending');

  return (
    <div className="flex flex-col bg-gray-50">
      {/* Category Tabs */}
      <CategoryTabs />

      {/* Game Grid */}
      <GameGrid />
    </div>
  );
}
