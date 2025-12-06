"use client";

interface SidebarProps {
  isOpen: boolean;
  onClose: () => void;
}

export default function Sidebar({ isOpen, onClose }: SidebarProps) {
  if (!isOpen) return null;

  return (
    <>
      {/* Overlay pour fermer le panneau en cliquant à l'extérieur */}
      <div
        className="fixed inset-0 bg-black/50 z-40"
        onClick={onClose}
      />
      
      {/* Panneau latéral */}
      <div className="fixed top-0 left-0 h-full w-48 bg-[#252526] border-r border-[#3e3e42] z-50 flex flex-col">
        {/* En-tête du panneau */}
        <div className="h-10 flex items-center justify-between px-4 border-b border-[#3e3e42] bg-[#2d2d30]">
          <h2 className="text-sm font-semibold text-white">Serveurs</h2>
          <button
            onClick={onClose}
            className="p-1 text-gray-400 hover:text-white hover:bg-[#3e3e42] rounded transition-colors"
            title="Fermer le panneau"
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
              <line x1="18" y1="6" x2="6" y2="18" />
              <line x1="6" y1="6" x2="18" y2="18" />
            </svg>
          </button>
        </div>

        {/* Contenu du panneau */}
        <div className="flex-1 overflow-y-auto p-4">
          <div className="space-y-4">
            {/* Section exemple */}
            <div>
              <ul className="space-y-1">
                <li>
                  <button className="w-full text-left px-2 py-1.5 text-sm text-gray-300 hover:bg-[#2d2d30] rounded transition-colors">
                    Option 1
                  </button>
                </li>
                <li>
                  <button className="w-full text-left px-2 py-1.5 text-sm text-gray-300 hover:bg-[#2d2d30] rounded transition-colors">
                    Option 2
                  </button>
                </li>
                <li>
                  <button className="w-full text-left px-2 py-1.5 text-sm text-gray-300 hover:bg-[#2d2d30] rounded transition-colors">
                    Option 3
                  </button>
                </li>
              </ul>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}

