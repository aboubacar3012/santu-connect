"use client";

export default function Header() {
  const handleNewTab = () => {
    // TODO: Implémenter l'ouverture d'un nouvel onglet
    console.log("Nouvel onglet");
  };

  return (
    <div className="fixed top-0 left-0 right-0 z-50 bg-[#2d2d30] border-b border-[#3e3e42] h-10 flex items-center">
      <div className="flex items-center justify-start w-full px-4">
        {/* Bouton pour ouvrir un nouvel onglet */}
        <button
          onClick={handleNewTab}
          className="p-1.5 text-gray-400 hover:text-white hover:bg-[#3e3e42]/50 rounded-md transition-colors"
          title="Nouvel onglet"
        >
          <svg
            width="16"
            height="16"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <line x1="12" y1="5" x2="12" y2="19" />
            <line x1="5" y1="12" x2="19" y2="12" />
          </svg>
        </button>
      </div>
    </div>
  );
}

