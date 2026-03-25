import { useState, useEffect } from "react"
import { supabase } from "@/lib/supabase"
import type { Player } from "@/components/player-management"
import { Input } from "@/components/ui/input"

import {
  DndContext,
  DragOverlay,
  closestCorners,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  type DragStartEvent,
  type DragEndEvent,
  useDroppable,
  useDraggable,
} from "@dnd-kit/core"

// Extend Player to have current_court locally
export type CourtPlayer = Player & { current_court?: string; id?: string }

export function CourtManagement() {
  const [players, setPlayers] = useState<CourtPlayer[]>([])
  const [loading, setLoading] = useState(true)
  const [activeId, setActiveId] = useState<string | null>(null)

  // Dynamic layout state
  const [numSections, setNumSections] = useState(2)
  const [courtsPerSection, setCourtsPerSection] = useState(4)

  // Configure sensors for drag-and-drop
  const sensors = useSensors(
    useSensor(PointerSensor, {
      activationConstraint: {
        distance: 5, // 5px movement before drag starts (allows clicking inside the item)
      },
    }),
    useSensor(KeyboardSensor)
  )

  useEffect(() => {
    fetchPlayers()
  }, [])

  async function fetchPlayers() {
    setLoading(true)
    const { data, error } = await supabase
      .from("players")
      .select("*")

    if (!error && data) {
      // If current_court is null in the database, we treat it as 'bench'
      // We also fallback for user_id if the old 'id' column is still returning data
      const initializedData = data.map(p => ({
        ...p,
        user_id: p.user_id || p.id || crypto.randomUUID(),
        current_court: p.current_court || 'bench'
      }))
      setPlayers(initializedData)
    }
    setLoading(false)
  }

  const handleDragStart = (event: DragStartEvent) => {
    setActiveId(event.active.id as string)
  }

  const handleDragEnd = async (event: DragEndEvent) => {
    const { active, over } = event
    setActiveId(null)

    if (!over) return

    const playerId = active.id as string
    const targetCourtId = over.id as string

    // Find player and their current court
    const playerToMove = players.find(p => p.user_id === playerId)
    if (!playerToMove) return

    if (playerToMove.current_court === targetCourtId) return

    // Optimistic UI update
    setPlayers(prev => prev.map(p => {
      if (p.user_id === playerId) {
        return { ...p, current_court: targetCourtId }
      }
      return p
    }))

    // Persist to Supabase
    await supabase
      .from("players")
      .update({ current_court: targetCourtId })
      .eq("user_id", playerToMove.user_id)
  }

  const activePlayer = players.find(p => p.user_id === activeId)

  // Helper to check if a court still exists dynamically
  const isCourtValid = (courtId?: string) => {
    if (!courtId || courtId === 'bench') return true
    const match = courtId.match(/s(\d+)_c(\d+)/)
    if (match) {
      const s = parseInt(match[1])
      const c = parseInt(match[2])
      return s < numSections && c < courtsPerSection
    }
    return false
  }

  if (loading) {
    return <div className="p-8 text-muted-foreground">Loading courts...</div>
  }

  // Generate sections and courts
  const sections = Array.from({ length: numSections }, (_, i) => i)
  const courtsArr = Array.from({ length: courtsPerSection }, (_, i) => i)

  return (
    <DndContext
      sensors={sensors}
      collisionDetection={closestCorners}
      onDragStart={handleDragStart}
      onDragEnd={handleDragEnd}
    >
      <div className="flex h-full w-full gap-4 flex-col lg:flex-row">
        {/* Bench Area */}
        <div className="lg:w-52 flex-shrink-0 flex flex-col bg-muted/30 rounded-lg p-3 min-h-[250px] lg:h-full">
          <h2 className="text-xl font-bold tracking-tight mb-4">The Bench</h2>
          <p className="text-sm text-muted-foreground mb-4">Drag players from here onto the courts.</p>
          <DroppableArea id="bench" className="flex-1 overflow-y-auto space-y-2 pb-12">
            {players.filter(p => !isCourtValid(p.current_court)).map(player => (
              <DraggablePlayer key={player.user_id} player={player} />
            ))}
            {players.filter(p => !isCourtValid(p.current_court)).length === 0 && (
              <div className="text-center p-8 text-muted-foreground border-2 border-dashed border-border rounded-md">
                No players on the bench.
              </div>
            )}
          </DroppableArea>
        </div>

        {/* The Hall */}
        <div className="flex-1 overflow-hidden flex flex-col bg-background rounded-lg p-3 min-h-[600px] lg:min-h-0 h-full">
          <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center mb-4 gap-4">
            <h2 className="text-2xl font-bold tracking-tight">The Hall</h2>
            <div className="flex items-center gap-4 bg-muted/30 p-2 rounded-md border border-border">
              <div className="flex items-center gap-2">
                <label htmlFor="sections" className="text-sm font-semibold whitespace-nowrap">Sections:</label>
                <Input
                  id="sections"
                  type="number"
                  min={1}
                  max={6}
                  value={numSections}
                  onChange={(e) => setNumSections(Number(e.target.value) || 1)}
                  className="w-16 h-8 text-sm"
                />
              </div>
              <div className="flex items-center gap-2">
                <label htmlFor="courts" className="text-sm font-semibold whitespace-nowrap">Courts/Sec:</label>
                <Input
                  id="courts"
                  type="number"
                  min={1}
                  max={12}
                  value={courtsPerSection}
                  onChange={(e) => setCourtsPerSection(Number(e.target.value) || 1)}
                  className="w-16 h-8 text-sm"
                />
              </div>
            </div>
          </div>

          <div
            className="flex-1 grid gap-3 h-full overflow-y-auto overflow-x-hidden min-h-0 pr-1"
            style={{ gridTemplateColumns: `repeat(${numSections}, minmax(0, 1fr))` }}
          >
            {sections.map(sectionIndex => (
              <div key={`section-${sectionIndex}`} className="flex flex-col gap-4 border border-border bg-muted/10 rounded-md p-4">
                <h3 className="text-lg font-semibold bg-muted py-2 px-3 rounded-md text-center">
                  Section {sectionIndex + 1}
                </h3>
                <div className="flex-1 grid gap-4" style={{ gridTemplateRows: `repeat(${courtsPerSection}, minmax(100px, 1fr))` }}>
                  {courtsArr.map(courtIndex => {
                    const courtId = `s${sectionIndex}_c${courtIndex}`
                    const playersOnCourt = players.filter(p => p.current_court === courtId)

                    return (
                      <DroppableArea
                        key={courtId}
                        id={courtId}
                        className="border-2 border-border/80 bg-card rounded-md p-3 flex flex-col min-h-[100px]"
                      >
                        <div className="text-xs font-semibold text-muted-foreground uppercase opacity-70 mb-2 border-b pb-1">
                          Court {courtIndex + 1}
                        </div>
                        <div className="flex-1 flex flex-wrap gap-2 content-start">
                          {playersOnCourt.map(player => (
                            <div key={player.user_id} className="w-[calc(50%-0.25rem)]">
                              <DraggablePlayer player={player} />
                            </div>
                          ))}
                        </div>
                      </DroppableArea>
                    )
                  })}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      <DragOverlay>
        {activePlayer ? <PlayerCard player={activePlayer} isOverlay /> : null}
      </DragOverlay>
    </DndContext>
  )
}

// ----- Helper Components for DnD -----

function DroppableArea({ id, children, className }: { id: string, children: React.ReactNode, className?: string }) {
  const { isOver, setNodeRef } = useDroppable({ id })

  return (
    <div
      ref={setNodeRef}
      className={`${className} transition-colors ${isOver ? 'bg-primary/10 ring-2 ring-primary border-primary' : ''}`}
    >
      {children}
    </div>
  )
}

function DraggablePlayer({ player }: { player: CourtPlayer }) {
  const { attributes, listeners, setNodeRef, isDragging } = useDraggable({
    id: player.user_id || '',
  })

  const style = {
    opacity: isDragging ? 0.4 : 1,
  }

  return (
    <div
      ref={setNodeRef}
      style={style}
      {...listeners}
      {...attributes}
      className={`cursor-grab active:cursor-grabbing touch-none h-full`}
    >
      <PlayerCard player={player} />
    </div>
  )
}

function PlayerCard({ player, isOverlay }: { player: CourtPlayer, isOverlay?: boolean }) {
  // Color coding by skill level
  const getLevelColor = (level: string) => {
    switch (level?.toLowerCase()) {
      case 'beginner': return 'bg-blue-500/10 text-blue-500 border-blue-500/20'
      case 'rec': return 'bg-green-500/10 text-green-500 border-green-500/20'
      case 'dev': return 'bg-yellow-500/10 text-yellow-500 border-yellow-500/20'
      case 'squad': return 'bg-orange-500/10 text-orange-500 border-orange-500/20'
      case 'harry jones': return 'bg-purple-500/10 text-purple-500 border-purple-500/20'
      default: return 'bg-primary/10 text-primary border-primary/20'
    }
  }

  return (
    <div className={`p-2 border rounded-md shadow-sm bg-background text-sm flex flex-col pointer-events-none transition-shadow h-full ${isOverlay ? 'shadow-lg ring-2 ring-primary scale-105' : 'hover:border-primary/50 hover:shadow-md'}`}>
      <span className="font-semibold truncate leading-tight">{player.name}</span>
      <span className={`text-[10px] mt-1 px-1 py-0.5 rounded-sm border w-fit font-medium uppercase tracking-wider leading-none ${getLevelColor(player.skill_level)}`}>
        {player.skill_level}
      </span>
    </div>
  )
}
