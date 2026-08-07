import { useState, useEffect } from "react"
import { supabase } from "@/lib/supabase"
import type { Player } from "@/components/player-management"
import { Input } from "@/components/ui/input"
import { Button } from "@/components/ui/button"
import { Minus, Plus } from "lucide-react"

import {
  DndContext,
  DragOverlay,
  pointerWithin,
  MeasuringStrategy,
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
  const [numSections, setNumSections] = useState(() => {
    const saved = sessionStorage.getItem("norris_num_sections")
    return saved ? parseInt(saved, 10) : 2
  })
  const [courtsPerSection, setCourtsPerSection] = useState(() => {
    const saved = sessionStorage.getItem("norris_courts_per_section")
    return saved ? parseInt(saved, 10) : 4
  })
  const [inputSections, setInputSections] = useState(() => String(sessionStorage.getItem("norris_num_sections") || "2"))
  const [inputCourts, setInputCourts] = useState(() => String(sessionStorage.getItem("norris_courts_per_section") || "4"))

  // Keep sessionStorage in sync
  useEffect(() => {
    sessionStorage.setItem("norris_num_sections", numSections.toString())
  }, [numSections])

  useEffect(() => {
    sessionStorage.setItem("norris_courts_per_section", courtsPerSection.toString())
  }, [courtsPerSection])

  // Reset layout and courts to defaults
  const handleReset = async () => {
    // 1. Reset UI layout
    setNumSections(2)
    setCourtsPerSection(4)
    setInputSections("2")
    setInputCourts("4")

    // 2. Clear all players to bench visually and optimistically
    setPlayers(prev => prev.map(p => ({ ...p, current_court: 'bench' })))

    // 3. Update Supabase background
    const { data: { session } } = await supabase.auth.getSession()
    if (session) {
      await supabase.from("players").update({ current_court: 'bench' }).neq('current_court', 'bench')
    }

    // 4. Update session storage guests
    const localGuestsStr = sessionStorage.getItem("norris_guest_players")
    if (localGuestsStr) {
      const localGuests = JSON.parse(localGuestsStr)
      const updatedGuests = localGuests.map((g: any) => ({ ...g, current_court: 'bench' }))
      sessionStorage.setItem("norris_guest_players", JSON.stringify(updatedGuests))
    }
  }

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

    const localGuestsStr = sessionStorage.getItem("norris_guest_players")
    const localGuests = localGuestsStr ? JSON.parse(localGuestsStr) : []

    let initializedData: CourtPlayer[] = []
    if (!error && data) {
      initializedData = data.map(p => ({
        ...p,
        id: String(p.user_id),
        current_court: p.current_court || 'bench'
      }))
    }

    const initializedGuests = localGuests.map((g: any) => ({
      ...g,
      id: String(g.user_id),
      current_court: g.current_court || 'bench'
    }))

    setPlayers([...initializedData, ...initializedGuests])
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
    const playerToMove = players.find(p => String(p.user_id) === playerId)
    if (!playerToMove) return

    if (playerToMove.current_court === targetCourtId) return

    // Optimistic UI update
    setPlayers(prev => prev.map(p => {
      if (String(p.user_id) === playerId) {
        return { ...p, current_court: targetCourtId }
      }
      return p
    }))

    // Persist to Storage
    if (playerToMove.is_guest) {
      const localGuestsStr = sessionStorage.getItem("norris_guest_players")
      let localGuests = localGuestsStr ? JSON.parse(localGuestsStr) : []
      localGuests = localGuests.map((g: any) => String(g.user_id) === playerId ? { ...g, current_court: targetCourtId } : g)
      sessionStorage.setItem("norris_guest_players", JSON.stringify(localGuests))
    } else {
      await supabase
        .from("players")
        .update({ current_court: targetCourtId })
        .eq("user_id", playerToMove.user_id)
    }
  }

  async function handleGameEnd(courtId: string, outcome: 'A' | 'B' | 'cancel') {
    const playersOnCourt = players.filter(p => p.current_court?.startsWith(courtId))
    if (playersOnCourt.length === 0) return

    // Optimistically update UI
    const updatedPlayers = players.map(p => {
      if (p.current_court?.startsWith(courtId)) {
        let isWinner = false
        if (outcome === 'A' && p.current_court.endsWith('_A')) isWinner = true
        if (outcome === 'B' && p.current_court.endsWith('_B')) isWinner = true

        return {
          ...p,
          current_court: 'bench',
          wins: (p.wins || 0) + (isWinner ? 1 : 0),
          total_sessions: (p.total_sessions || 0) + (outcome !== 'cancel' ? 1 : 0)
        }
      }
      return p
    })
    setPlayers(updatedPlayers)

    // Sync to Supabase and Session in background
    let guestsUpdated = false
    const localGuestsStr = sessionStorage.getItem("norris_guest_players")
    let localGuests = localGuestsStr ? JSON.parse(localGuestsStr) : []

    for (const p of playersOnCourt) {
      let isWinner = false
      if (outcome === 'A' && p.current_court?.endsWith('_A')) isWinner = true
      if (outcome === 'B' && p.current_court?.endsWith('_B')) isWinner = true

      const incrementWins = isWinner ? 1 : 0
      const incrementSessions = outcome !== 'cancel' ? 1 : 0

      if (p.is_guest) {
        localGuests = localGuests.map((g: any) => g.user_id === p.user_id ? {
          ...g,
          current_court: 'bench',
          wins: (g.wins || 0) + incrementWins,
          total_sessions: (g.total_sessions || 0) + incrementSessions
        } : g)
        guestsUpdated = true
      } else {
        await supabase.from('players').update({
          current_court: 'bench',
          wins: (p.wins || 0) + incrementWins,
          total_sessions: (p.total_sessions || 0) + incrementSessions
        }).eq('user_id', p.user_id)
      }
    }

    if (guestsUpdated) {
      sessionStorage.setItem("norris_guest_players", JSON.stringify(localGuests))
    }
  }

  const activePlayer = players.find(p => String(p.user_id) === activeId)

  // Helper to check if a court still exists dynamically
  const isCourtValid = (courtId?: string) => {
    if (!courtId || courtId === 'bench') return false
    const match = courtId.match(/s(\d+)_c(\d+)(?:_[AB])?/)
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
      collisionDetection={pointerWithin}
      measuring={{
        droppable: {
          strategy: MeasuringStrategy.Always,
        },
      }}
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
          <div className="flex flex-col sm:flex-row sm:justify-start sm:items-center mb-4 gap-4 sm:gap-6">
            <h2 className="text-2xl font-bold tracking-tight">The Hall</h2>
            <div className="flex flex-wrap items-center gap-3 sm:gap-4 bg-muted/40 px-2.5 py-1.5 rounded-lg border border-border">

              {/* Sections Control */}
              <div className="flex items-center gap-2">
                <label htmlFor="sections" className="text-xs sm:text-sm font-medium text-muted-foreground whitespace-nowrap">Sections</label>
                <div className="flex items-center">
                  <Button
                    variant="outline"
                    size="icon"
                    className="h-8 w-8 rounded-r-none shadow-none"
                    onClick={() => {
                      if (numSections > 1) {
                        setNumSections(numSections - 1)
                        setInputSections(String(numSections - 1))
                      }
                    }}
                    disabled={numSections <= 1}
                  >
                    <Minus className="h-3.5 w-3.5" />
                  </Button>
                  <Input
                    id="sections"
                    type="number"
                    min={1}
                    max={6}
                    value={inputSections}
                    onChange={(e) => {
                      setInputSections(e.target.value)
                      const val = parseInt(e.target.value)
                      if (!isNaN(val) && val >= 1 && val <= 6) {
                        setNumSections(val)
                      }
                    }}
                    onBlur={() => {
                      const val = parseInt(inputSections)
                      if (isNaN(val) || val < 1 || val > 6) {
                        setInputSections(String(numSections))
                      }
                    }}
                    className="w-10 h-8 text-sm text-center font-medium rounded-none border-x-0 shadow-none focus-visible:ring-0 focus-visible:ring-offset-0 [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
                  />
                  <Button
                    variant="outline"
                    size="icon"
                    className="h-8 w-8 rounded-l-none shadow-none"
                    onClick={() => {
                      if (numSections < 6) {
                        setNumSections(numSections + 1)
                        setInputSections(String(numSections + 1))
                      }
                    }}
                    disabled={numSections >= 6}
                  >
                    <Plus className="h-3.5 w-3.5" />
                  </Button>
                </div>
              </div>

              {/* Courts Control */}
              <div className="flex items-center gap-2">
                <label htmlFor="courts" className="text-xs sm:text-sm font-medium text-muted-foreground whitespace-nowrap">Courts</label>
                <div className="flex items-center">
                  <Button
                    variant="outline"
                    size="icon"
                    className="h-8 w-8 rounded-r-none shadow-none"
                    onClick={() => {
                      if (courtsPerSection > 1) {
                        setCourtsPerSection(courtsPerSection - 1)
                        setInputCourts(String(courtsPerSection - 1))
                      }
                    }}
                    disabled={courtsPerSection <= 1}
                  >
                    <Minus className="h-3.5 w-3.5" />
                  </Button>
                  <Input
                    id="courts"
                    type="number"
                    min={1}
                    max={8}
                    value={inputCourts}
                    onChange={(e) => {
                      setInputCourts(e.target.value)
                      const val = parseInt(e.target.value)
                      if (!isNaN(val) && val >= 1 && val <= 8) {
                        setCourtsPerSection(val)
                      }
                    }}
                    onBlur={() => {
                      const val = parseInt(inputCourts)
                      if (isNaN(val) || val < 1 || val > 8) {
                        setInputCourts(String(courtsPerSection))
                      }
                    }}
                    className="w-10 h-8 text-sm text-center font-medium rounded-none border-x-0 shadow-none focus-visible:ring-0 focus-visible:ring-offset-0 [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
                  />
                  <Button
                    variant="outline"
                    size="icon"
                    className="h-8 w-8 rounded-l-none shadow-none"
                    onClick={() => {
                      if (courtsPerSection < 8) {
                        setCourtsPerSection(courtsPerSection + 1)
                        setInputCourts(String(courtsPerSection + 1))
                      }
                    }}
                    disabled={courtsPerSection >= 8}
                  >
                    <Plus className="h-3.5 w-3.5" />
                  </Button>
                </div>
              </div>

              {/* Reset Control */}
              <div className="flex items-center border-l border-border/50 pl-3 sm:pl-4">
                <Button
                  variant="destructive"
                  size="sm"
                  className="h-8 text-xs font-semibold shadow-sm px-3"
                  onClick={() => {
                    if (window.confirm("Are you sure you want to completely clear the courts and move all players back to the bench?")) {
                      handleReset()
                    }
                  }}
                >
                  Reset Layout
                </Button>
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
                    const playersSideA = players.filter(p => p.current_court === `${courtId}_A`)
                    const playersSideB = players.filter(p => p.current_court === `${courtId}_B`)

                    return (
                      <div key={courtId} className="flex flex-col border-2 border-border/80 rounded-md overflow-hidden min-h-[160px] bg-emerald-600/10 dark:bg-emerald-900/20 relative shadow-xs">
                        <div className="text-xs font-semibold text-center bg-card/80 backdrop-blur-sm py-1 border-b z-10 text-foreground">
                          Court {courtIndex + 1}
                        </div>
                        <div className="flex-1 flex relative ring-2 ring-white/40 m-2 rounded-sm bg-emerald-500/20 overflow-hidden group">
                          {/* Net line in middle */}
                          <div className="absolute left-1/2 top-0 bottom-0 w-[2px] bg-white/60 -translate-x-1/2 border-l border-dashed border-emerald-900/20 z-0 pointer-events-none"></div>

                          {/* Game Control Overlay */}
                          <div className="absolute inset-x-0 bottom-0 h-10 bg-background/95 backdrop-blur-sm border-t border-black/10 z-20 flex items-center justify-between gap-1 transition-transform duration-200 translate-y-full group-hover:translate-y-0 p-1">
                            <Button size="sm" variant="default" className="flex-1 h-7 text-xs bg-emerald-600 hover:bg-emerald-700 shadow-sm" onClick={() => handleGameEnd(courtId, 'A')}>A Won</Button>
                            <Button size="sm" variant="destructive" className="h-7 px-3 text-xs shadow-sm" onClick={() => handleGameEnd(courtId, 'cancel')}>Cancel Game</Button>
                            <Button size="sm" variant="default" className="flex-1 h-7 text-xs bg-emerald-600 hover:bg-emerald-700 shadow-sm" onClick={() => handleGameEnd(courtId, 'B')}>B Won</Button>
                          </div>

                          <DroppableArea id={`${courtId}_A`} className="flex-1 p-2 flex flex-col gap-2 content-start z-10 rounded-l-sm hover:bg-emerald-500/10">
                            {playersSideA.map(player => (
                              <div key={player.user_id} className="w-full">
                                <DraggablePlayer player={player} />
                              </div>
                            ))}
                          </DroppableArea>
                          <DroppableArea id={`${courtId}_B`} className="flex-1 p-2 flex flex-col gap-2 content-start z-10 rounded-r-sm hover:bg-emerald-500/10">
                            {playersSideB.map(player => (
                              <div key={player.user_id} className="w-full">
                                <DraggablePlayer player={player} />
                              </div>
                            ))}
                          </DroppableArea>
                        </div>
                      </div>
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
    id: String(player.user_id),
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
      className={`cursor-grab active:cursor-grabbing touch-none`}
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
    <div className={`py-1.5 px-2 border rounded-md shadow-sm bg-background flex flex-col pointer-events-none transition-shadow ${isOverlay ? 'shadow-lg ring-2 ring-primary scale-105' : 'hover:border-primary/50 hover:shadow-md'}`}>
      <span className="font-semibold text-xs truncate leading-tight">{player.name}</span>
      <span className={`text-[10px] mt-1 px-1 py-0.5 rounded-sm border w-fit font-medium uppercase tracking-wider leading-none ${getLevelColor(player.skill_level)}`}>
        {player.skill_level}
      </span>
    </div>
  )
}
