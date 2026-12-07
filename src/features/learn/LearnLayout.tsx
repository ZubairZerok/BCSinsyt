import React from 'react';
import { Outlet } from 'react-router-dom';

export const LearnLayout: React.FC = () => {
  return (
    <div className="w-full min-h-screen">
      <Outlet />
    </div>
  );
};
