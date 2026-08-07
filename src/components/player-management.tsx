import { useState, useEffect } from "react"
import { supabase } from "@/lib/supabase"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card"

export type Player = {
  user_id: number
  username: string
  name: string
  skill_level: string
  wins?: number
  total_sessions?: number
  is_guest?: boolean
}

export function PlayerManagement() {
  const [players, setPlayers] = useState<Player[]>([])
  const [loading, setLoading] = useState(true)
  const [errorMsg, setErrorMsg] = useState("")

  // Add new player form state
  const [username, setUsername] = useState("")
  const [name, setName] = useState("")
  const [level, setLevel] = useState("Beginner")
  const [isGuest, setIsGuest] = useState(false)

  const [session, setSession] = useState("")
  useEffect(() => {
    fetchPlayers()
  }, [])

  async function fetchPlayers() {
    setLoading(true)
    const { data, error } = await supabase
      .from("players")
      .select("*")
      .order("name", { ascending: true })

    const localGuestsStr = sessionStorage.getItem("norris_guest_players")
    const localGuests = localGuestsStr ? JSON.parse(localGuestsStr) : []

    if (error) {
      setErrorMsg(error.message)
    } else {
      setPlayers([...(data || []), ...localGuests])
    }
    setLoading(false)
  }

  async function handleAddPlayer(e: React.FormEvent) {
    e.preventDefault()
    setErrorMsg("")

    if (isGuest) {
      const guestId = Date.now()
      const newGuest: Player = {
        user_id: guestId,
        username: "Guest",
        name: name + " (Guest)",
        skill_level: level,
        is_guest: true,
        wins: 0,
        total_sessions: 0,
      }
      const localGuestsStr = sessionStorage.getItem("norris_guest_players")
      const localGuests = localGuestsStr ? JSON.parse(localGuestsStr) : []
      localGuests.push(newGuest)
      sessionStorage.setItem("norris_guest_players", JSON.stringify(localGuests))
      
      setPlayers([...players, newGuest])
      setName("")
      setLevel("Beginner")
      return
    }

    // Since the database identity property hasn't fully applied yet, we'll quickly restore the manual generation fallback
    let nextId = 1
    const { data: maxData } = await supabase
      .from("players")
      .select("user_id")
      .order("user_id", { ascending: false })
      .limit(1)

    if (maxData && maxData.length > 0) {
      nextId = maxData[0].user_id + 1
    }

    const { data, error } = await supabase
      .from("players")
      .insert([{ user_id: nextId, username: username, name: name, skill_level: level }])
      .select()

    if (error) {
      setErrorMsg(error.message)
    } else if (data) {
      setPlayers([...players, ...data])
      setUsername("")
      setName("")
      setLevel("Beginner")
    }
  }

  async function handleDeletePlayer(id: number) {
    const playerToDelete = players.find((p) => p.user_id === id)
    
    if (playerToDelete?.is_guest) {
      const localGuestsStr = sessionStorage.getItem("norris_guest_players")
      let localGuests = localGuestsStr ? JSON.parse(localGuestsStr) : []
      localGuests = localGuests.filter((g: Player) => g.user_id !== id)
      sessionStorage.setItem("norris_guest_players", JSON.stringify(localGuests))
      
      setPlayers(players.filter((p) => p.user_id !== id))
      return
    }

    const { error } = await supabase.from("players").delete().eq("user_id", id)

    if (error) {
      setErrorMsg(error.message)
    } else {
      setPlayers(players.filter((p) => p.user_id !== id))
    }
  }

  return (
    <div className="space-y-8">
      <div>
        <h2 className="text-3xl font-bold tracking-tight text-primary">Player Management</h2>
        <p className="text-muted-foreground mt-2">Add, edit, and organize your badminton players.</p>
      </div>

      {errorMsg && (
        <div className="p-4 rounded-md border border-destructive/50 bg-destructive/10 text-destructive text-sm font-medium">
          {errorMsg}
        </div>
      )}

      <div className="grid gap-8 md:grid-cols-3">
        <Card className="md:col-span-1 h-fit">
          <form onSubmit={handleAddPlayer}>
            <CardHeader>
              <CardTitle>Add Player</CardTitle>
              <CardDescription>Fill out details to register a new player.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center gap-2 pb-2">
                <input
                  type="checkbox"
                  id="is-guest"
                  className="h-4 w-4 rounded border-gray-300 text-primary focus:ring-primary accent-primary"
                  checked={isGuest}
                  onChange={(e) => setIsGuest(e.target.checked)}
                />
                <Label htmlFor="is-guest" className="font-medium cursor-pointer">Register as Guest (Local Only)</Label>
              </div>

              {!isGuest && (
                <div className="space-y-2">
                  <Label htmlFor="username">University Username</Label>
                  <Input
                    id="username"
                    required
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    placeholder="e.g. jdoe123"
                  />
                </div>
              )}
              <div className="space-y-2">
                <Label htmlFor="name">Full Name</Label>
                <Input
                  id="name"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="John Doe"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="level">Skill Level</Label>
                <select
                  id="level"
                  className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-base ring-offset-background placeholder:text-muted-foreground focus:outline-hidden focus:ring-2 focus:ring-ring focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50 md:text-sm"
                  value={level}
                  onChange={(e) => setLevel(e.target.value)}
                >
                  <option value="Beginner">Beginner</option>
                  <option value="Rec">Rec</option>
                  <option value="Dev">Dev</option>
                  <option value="Squad">Squad</option>
                  <option value="Harry Jones">Harry Jones</option>
                </select>
              </div>
              <Button type="submit" className="w-full">
                Add Player
              </Button>
            </CardContent>
          </form>
        </Card>

        <Card className="md:col-span-2">
          <CardHeader className="flex flex-row items-center justify-between gap-1">
            <CardTitle>Player Roster</CardTitle>
          
          <div className="md:col-span-2">
                <Label htmlFor="session">Session</Label>
                <select
                  id="session"
                  className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-base ring-offset-background placeholder:text-muted-foreground focus:outline-hidden focus:ring-2 focus:ring-ring focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50 md:text-sm"
                  value={session}
                  onChange={(e) => setLevel(e.target.value)}
                >
                  <option value="s1">Beginner</option>
                  <option value="s2">Rec</option>
                  <option value="s">Dev</option>
                  <option value="Squad">Squad</option>
                  <option value="Harry Jones">Harry Jones</option>
                </select>
              </div>
              </CardHeader>
          <CardContent>
            {loading ? (
              <p className="text-sm text-muted-foreground">Loading players...</p>
            ) : players.length === 0 ? (
              <p className="text-sm text-muted-foreground">No players found in the database. Add one to see them here.</p>
            ) : (
              <div className="rounded-md border">
                <table className="w-full text-sm text-left">
                  <thead className="bg-muted">
                    <tr>
                      <th className="p-3 font-medium text-muted-foreground border-b">Uni Username</th>
                      <th className="p-3 font-medium text-muted-foreground border-b">Name</th>
                      <th className="p-3 font-medium text-muted-foreground border-b">Skill Level</th>
                      <th className="p-3 font-medium text-muted-foreground border-b">Wins</th>
                      <th className="p-3 font-medium text-muted-foreground border-b">Total Sessions</th>
                      <th className="p-3 font-medium text-muted-foreground border-b text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {players.map((player) => (
                      <tr key={player.user_id} className="border-b transition-colors hover:bg-muted/50 last:border-0">
                        <td className="p-3 align-middle font-mono text-xs text-muted-foreground">{player.username}</td>
                        <td className="p-3 align-middle font-medium">{player.name}</td>
                        <td className="p-3 align-middle">
                          <span className="inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold bg-primary/10 text-primary">
                            {player.skill_level}
                          </span>
                        </td>
                        <td className="p-3 align-middle font-semibold text-foreground">{player.wins || 0}</td>
                        <td className="p-3 align-middle text-muted-foreground">{player.total_sessions || 0}</td>
                        <td className="p-3 align-middle text-right">
                          <Button
                            variant="destructive"
                            size="sm"
                            type="button"
                            onClick={() => handleDeletePlayer(player.user_id)}
                          >
                            Delete
                          </Button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
