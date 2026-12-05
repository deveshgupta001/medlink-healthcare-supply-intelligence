import {useCallback, useMemo, useRef, useState, type KeyboardEvent} from 'react';
import {CheckCircle2, X} from 'lucide-react';
import {ErrorBoundary} from './components/ErrorBoundary';
import {ExpiryWorkspace} from './components/ExpiryWorkspace';
import {Header} from './components/Header';
import {IntelligenceWorkspace} from './components/IntelligenceWorkspace';
import {InventoryFormModal} from './components/InventoryFormModal';
import {NetworkOverviewBar} from './components/NetworkOverviewBar';
import {OverviewWorkspace} from './components/OverviewWorkspace';
import {ProcurementWorkspace} from './components/ProcurementWorkspace';
import {RedistributionWorkspace} from './components/RedistributionWorkspace';
import {TransferApprovalModal} from './components/TransferApprovalModal';
import {useDebouncedValue} from './hooks/useDebouncedValue';
import {useSupplyChain} from './hooks/useSupplyChain';
import type {
  AnalyzedInventoryItem,
  InventoryFormInput,
  RiskLevel,
  TransferProposal,
  WorkspaceTabId,
} from './types/supplyChain';

const WORKSPACE_TABS: Array<{id: WorkspaceTabId; label: string}> = [
  {id: 'overview', label: 'Overview & Inventory'},
  {id: 'expiry', label: 'Expiry Intelligence'},
  {id: 'redistribution', label: 'Redistribution Hub'},
  {id: 'procurement', label: 'Procurement Planner'},
  {id: 'intelligence', label: 'AI Decision Intelligence'},
];

function MedLinkDashboard() {
  const {
    facilities,
    catalog,
    simulation,
    analyzedItems,
    proposals,
    procurementPlans,
    explainableDecisions,
    summary,
    approvedTransfers,
    approveProposal,
    upsertInventoryRecord,
    updateSimulation,
    resetSimulation,
  } = useSupplyChain();

  const [activeTab, setActiveTab] = useState<WorkspaceTabId>('overview');
  const [selectedFacilityId, setSelectedFacilityId] = useState<string>('all');
  const [selectedRisk, setSelectedRisk] = useState<RiskLevel | 'all'>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const debouncedSearch = useDebouncedValue(searchQuery, 180);

  const [reviewingProposal, setReviewingProposal] = useState<TransferProposal | null>(null);
  const [isInventoryModalOpen, setIsInventoryModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<AnalyzedInventoryItem | null>(null);
  const [statusBanner, setStatusBanner] = useState<string | null>(null);

  const tabRefs = useRef<Array<HTMLButtonElement | null>>([]);

  const facilityAndSearchItems = useMemo(() => {
    const query = debouncedSearch.trim().toLowerCase();
    return analyzedItems.filter((item) => {
      if (selectedFacilityId !== 'all' && item.facilityId !== selectedFacilityId) {
        return false;
      }
      if (query) {
        const haystack = [
          item.medicine.displayName,
          item.medicine.category,
          item.batchNumber,
          item.facility.displayName,
        ]
          .join(' ')
          .toLowerCase();
        if (!haystack.includes(query)) {
          return false;
        }
      }
      return true;
    });
  }, [analyzedItems, selectedFacilityId, debouncedSearch]);

  const filteredItems = useMemo(() => {
    if (selectedRisk === 'all') {
      return facilityAndSearchItems;
    }
    return facilityAndSearchItems.filter((item) => item.riskLevel === selectedRisk);
  }, [facilityAndSearchItems, selectedRisk]);

  const filteredProposals = useMemo(() => {
    const query = debouncedSearch.trim().toLowerCase();
    return proposals.filter((proposal) => {
      if (
        selectedFacilityId !== 'all' &&
        proposal.donorFacilityId !== selectedFacilityId &&
        proposal.recipientFacilityId !== selectedFacilityId
      ) {
        return false;
      }
      if (query) {
        const haystack = [
          proposal.medicineDisplayName,
          proposal.donorFacilityName,
          proposal.recipientFacilityName,
          proposal.donorBatchNumber,
        ]
          .join(' ')
          .toLowerCase();
        if (!haystack.includes(query)) {
          return false;
        }
      }
      return true;
    });
  }, [proposals, selectedFacilityId, debouncedSearch]);

  const filteredProcurementPlans = useMemo(() => {
    const query = debouncedSearch.trim().toLowerCase();
    return procurementPlans.filter((plan) => {
      if (selectedFacilityId !== 'all' && plan.facilityId !== selectedFacilityId) {
        return false;
      }
      if (query) {
        const haystack = [plan.medicineDisplayName, plan.facilityName].join(' ').toLowerCase();
        if (!haystack.includes(query)) {
          return false;
        }
      }
      return true;
    });
  }, [procurementPlans, selectedFacilityId, debouncedSearch]);

  const filteredDecisions = useMemo(() => {
    const query = debouncedSearch.trim().toLowerCase();
    const facilityName =
      selectedFacilityId === 'all'
        ? null
        : facilities.find((f) => f.id === selectedFacilityId)?.displayName ?? null;

    return explainableDecisions.filter((decision) => {
      if (facilityName && !decision.affectedFacilities.includes(facilityName)) {
        return false;
      }
      if (query) {
        const haystack = [
          decision.title,
          decision.medicineDisplayName,
          ...decision.affectedFacilities,
        ]
          .join(' ')
          .toLowerCase();
        if (!haystack.includes(query)) {
          return false;
        }
      }
      return true;
    });
  }, [explainableDecisions, facilities, selectedFacilityId, debouncedSearch]);

  const handleClearFilters = useCallback(() => {
    setSelectedFacilityId('all');
    setSelectedRisk('all');
    setSearchQuery('');
  }, []);

  const handleResetAll = useCallback(() => {
    resetSimulation();
    handleClearFilters();
    setStatusBanner('Simulation parameters and benchmark Facility A/B/C inventory restored.');
  }, [resetSimulation, handleClearFilters]);

  const handleApproveTransfer = useCallback(
    (proposal: TransferProposal, authorizedBy: string) => {
      approveProposal(proposal, authorizedBy);
      setReviewingProposal(null);
      setStatusBanner(
        `Transfer approved by ${authorizedBy}: ${proposal.recommendedUnits} units of ${proposal.medicineDisplayName} moved from ${proposal.donorFacilityName.split(' — ')[0]} to ${proposal.recipientFacilityName.split(' — ')[0]}.`,
      );
    },
    [approveProposal],
  );

  const handleSaveInventory = useCallback(
    (sanitized: InventoryFormInput) => {
      const mode = upsertInventoryRecord(sanitized);
      setIsInventoryModalOpen(false);
      setEditingItem(null);
      setStatusBanner(
        mode === 'updated'
          ? `Inventory batch ${sanitized.batchNumber} updated (${sanitized.currentStock} units).`
          : `New inventory batch ${sanitized.batchNumber} added (${sanitized.currentStock} units).`,
      );
    },
    [upsertInventoryRecord],
  );

  const handleTabKeyDown = (event: KeyboardEvent<HTMLButtonElement>, currentIndex: number) => {
    if (event.key === 'ArrowRight') {
      event.preventDefault();
      const next = (currentIndex + 1) % WORKSPACE_TABS.length;
      setActiveTab(WORKSPACE_TABS[next].id);
      tabRefs.current[next]?.focus();
    } else if (event.key === 'ArrowLeft') {
      event.preventDefault();
      const prev = (currentIndex - 1 + WORKSPACE_TABS.length) % WORKSPACE_TABS.length;
      setActiveTab(WORKSPACE_TABS[prev].id);
      tabRefs.current[prev]?.focus();
    } else if (event.key === 'Home') {
      event.preventDefault();
      setActiveTab(WORKSPACE_TABS[0].id);
      tabRefs.current[0]?.focus();
    } else if (event.key === 'End') {
      event.preventDefault();
      const last = WORKSPACE_TABS.length - 1;
      setActiveTab(WORKSPACE_TABS[last].id);
      tabRefs.current[last]?.focus();
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900">
      <a href="#main-content" className="skip-link">
        Skip to main workspace
      </a>

      <Header
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        onOpenAddModal={() => {
          setEditingItem(null);
          setIsInventoryModalOpen(true);
        }}
      />

      <main id="main-content" className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
        {/* Live polite notification region for transfer approvals and simulation updates */}
        <div aria-live="polite" aria-atomic="true">
          {statusBanner ? (
            <div className="bg-emerald-50 border border-emerald-300 text-emerald-950 rounded-xl px-4 py-3 flex items-center justify-between gap-4">
              <div className="flex items-center gap-2.5 text-sm font-medium">
                <CheckCircle2 className="w-5 h-5 text-emerald-800 shrink-0" aria-hidden="true" />
                <span>{statusBanner}</span>
              </div>
              <button
                type="button"
                onClick={() => setStatusBanner(null)}
                aria-label="Dismiss status notification"
                className="inline-flex items-center justify-center w-8 h-8 rounded-md text-emerald-900 hover:bg-emerald-100 transition-colors shrink-0"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>
          ) : null}
        </div>

        <NetworkOverviewBar
          summary={summary}
          simulation={simulation}
          facilities={facilities}
          selectedFacilityId={selectedFacilityId}
          selectedRisk={selectedRisk}
          searchQuery={searchQuery}
          onFacilityChange={setSelectedFacilityId}
          onRiskChange={setSelectedRisk}
          onSearchChange={setSearchQuery}
          onSimulationChange={updateSimulation}
          onResetSimulation={handleResetAll}
        />

        {/* Accessible Workspace Tab Bar */}
        <section aria-label="Operational workspaces" className="space-y-6">
          <div
            role="tablist"
            aria-label="Supply-chain operational views"
            className="flex flex-wrap items-center gap-2 p-1.5 bg-slate-200/70 border border-slate-200 rounded-xl"
          >
            {WORKSPACE_TABS.map((tab, index) => {
              const isSelected = activeTab === tab.id;
              const badgeCount =
                tab.id === 'redistribution'
                  ? proposals.length
                  : tab.id === 'expiry'
                    ? summary.expiryRiskBatchCount
                    : tab.id === 'procurement'
                      ? summary.pendingReorderCount
                      : null;

              return (
                <button
                  key={tab.id}
                  ref={(el) => {
                    tabRefs.current[index] = el;
                  }}
                  id={`tab-${tab.id}`}
                  role="tab"
                  type="button"
                  aria-selected={isSelected}
                  aria-controls={`panel-${tab.id}`}
                  tabIndex={isSelected ? 0 : -1}
                  onClick={() => setActiveTab(tab.id)}
                  onKeyDown={(event) => handleTabKeyDown(event, index)}
                  className={`px-4 py-2 min-h-[40px] rounded-lg text-sm font-semibold whitespace-nowrap shrink-0 transition-colors ${
                    isSelected
                      ? 'bg-white text-slate-900 shadow-sm'
                      : 'text-slate-700 hover:text-slate-900 hover:bg-white/60'
                  }`}
                >
                  <span>{tab.label}</span>
                  {badgeCount !== null ? (
                    <span className="ml-2 font-mono tabular-nums text-xs text-sky-800">
                      ({badgeCount})
                    </span>
                  ) : null}
                </button>
              );
            })}
          </div>

          <div
            id={`panel-${activeTab}`}
            role="tabpanel"
            aria-labelledby={`tab-${activeTab}`}
            tabIndex={0}
          >
            {activeTab === 'overview' ? (
              <OverviewWorkspace
                items={filteredItems}
                allItems={analyzedItems}
                facilities={facilities}
                catalog={catalog}
                proposals={proposals}
                onEditRecord={(item) => {
                  setEditingItem(item);
                  setIsInventoryModalOpen(true);
                }}
                onReviewProposal={setReviewingProposal}
                onClearFilters={handleClearFilters}
              />
            ) : null}

            {activeTab === 'expiry' ? (
              <ExpiryWorkspace
                items={facilityAndSearchItems}
                proposals={proposals}
                onReviewProposal={setReviewingProposal}
              />
            ) : null}

            {activeTab === 'redistribution' ? (
              <RedistributionWorkspace
                proposals={filteredProposals}
                approvedTransfers={approvedTransfers}
                simulation={simulation}
                onDistanceChange={(maxTransferDistanceKm) =>
                  updateSimulation({maxTransferDistanceKm})
                }
                onReviewProposal={setReviewingProposal}
              />
            ) : null}

            {activeTab === 'procurement' ? (
              <ProcurementWorkspace plans={filteredProcurementPlans} />
            ) : null}

            {activeTab === 'intelligence' ? (
              <IntelligenceWorkspace
                decisions={filteredDecisions}
                proposals={proposals}
                summary={summary}
                simulation={simulation}
                onReviewProposal={setReviewingProposal}
              />
            ) : null}
          </div>
        </section>
      </main>

      <footer className="border-t border-slate-200 bg-white mt-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-5 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-slate-600">
          <span>MedLink Healthcare Supply-Chain Intelligence</span>
          <span>
            Last-Mile Essential Medicine Coordination · WCAG 2.1 AA Accessible Interface
          </span>
        </div>
      </footer>

      <TransferApprovalModal
        proposal={reviewingProposal}
        onClose={() => setReviewingProposal(null)}
        onConfirm={handleApproveTransfer}
      />

      <InventoryFormModal
        isOpen={isInventoryModalOpen}
        editingItem={editingItem}
        facilities={facilities}
        catalog={catalog}
        onClose={() => {
          setIsInventoryModalOpen(false);
          setEditingItem(null);
        }}
        onSave={handleSaveInventory}
      />
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <MedLinkDashboard />
    </ErrorBoundary>
  );
}
