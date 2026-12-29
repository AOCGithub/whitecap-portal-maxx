export type Command =
  | { type: "task"; id: string; done: boolean; answer?: string }
  | { type: "message"; body: string }
  | {};
export type Data = {
  name: string;
  contact: string | null;
  seats: Array<{ id: string; title: string; stage: string; schedule: string }>;
  tasks: Array<{
    id: string;
    seat_id: string;
    title: string;
    category: string;
    details: string | null;
    done: boolean;
  }>;
  resources: Array<{
    title: string;
    content: string;
    source_url: string | null;
    cap_allowed: boolean;
  }>;
  messages: Array<{ id: string; mine: boolean; body: string }>;
};
