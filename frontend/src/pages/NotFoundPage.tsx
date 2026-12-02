import React from 'react';
import { Link } from 'react-router-dom';

export const NotFoundPage: React.FC = () => {
  return (
    <div className="min-h-screen bg-[#F5F8FD] flex flex-col items-center justify-center p-4 text-center">
      <div className="w-16 h-16 rounded-2xl bg-[#0B3D91] text-white flex items-center justify-center font-bold text-2xl mb-4 shadow-md">
        404
      </div>
      <h1 className="text-xl font-bold text-[#0B3D91]">Page Not Found</h1>
      <p className="text-xs text-gray-500 mt-1 max-w-sm">
        The requested resource or dashboard view does not exist or has been relocated.
      </p>
      <Link
        to="/"
        className="mt-5 px-5 py-2.5 bg-[#0B3D91] text-white text-xs font-bold rounded-full shadow-sm hover:bg-[#102A56] transition-all"
      >
        Return to Portal
      </Link>
    </div>
  );
};

