import { RelayRoom } from "@/components/relay/RelayRoom";

export default async function RoomPage({ params }: { params: Promise<{ room: string }> }) {
  const { room } = await params;
  return <RelayRoom code={room.toUpperCase()} />;
}
