import React from 'react';

export const TopBar: React.FC = () => {
  return (
    <header className="sticky top-0 z-30 border-b border-[#C2D4C9] bg-[#F5FBF7]/95 backdrop-blur-md dark:border-[#26332B] dark:bg-[#121A15]/95">
      {/* Top accent line matching logo charcoal ink & sage */}
      <div className="h-1 w-full bg-[#1B241E] dark:bg-[#A6B7AD]" aria-hidden="true" />
      <div className="mx-auto flex max-w-6xl items-center justify-start px-4 py-2.5 sm:px-6">
        <nav
          aria-label="Navigazione principale"
          className="flex items-center gap-6 sm:gap-7 text-sm font-semibold text-[#5A6B60] dark:text-[#9BB0A3]"
        >
          <a
            href="#notiziario"
            className="whitespace-nowrap shrink-0 border-b-2 border-[#1B241E] py-1 text-[#181E1A] dark:border-[#A6B7AD] dark:text-[#E0F2E6]"
          >
            Primo Piano
          </a>
          <a
            href="#ultima-ora"
            className="whitespace-nowrap shrink-0 border-b-2 border-transparent py-1 transition-colors hover:text-[#181E1A] dark:hover:text-[#E0F2E6]"
          >
            Ultima Ora
          </a>
          <a
            href="#agenda-eventi"
            className="whitespace-nowrap shrink-0 border-b-2 border-transparent py-1 transition-colors hover:text-[#181E1A] dark:hover:text-[#E0F2E6]"
          >
            Notiziario
          </a>
        </nav>
      </div>
    </header>
  );
};
