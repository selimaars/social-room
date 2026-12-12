type TableDefinition<
  Row,
  RequiredInsert extends keyof Row = never,
> = {
  Row: Row;
  Insert: Partial<Omit<Row, RequiredInsert>> & Pick<Row, RequiredInsert>;
  Update: Partial<Row>;
  Relationships: [];
};

type TimestampColumns = {
  created_at: string;
  updated_at: string;
};

export type ClientStatus = "active" | "paused" | "completed";
export type TaskStatus = "todo" | "in_progress" | "review" | "done";
export type TaskPriority = "low" | "medium" | "high";
export type ContentFormat = "reels" | "story" | "post" | "carousel" | "video";
export type ContentStatus =
  | "idea"
  | "in_progress"
  | "review"
  | "ready"
  | "published";
export type IdeaCategory =
  | "reels"
  | "stories"
  | "carousel"
  | "post"
  | "advertising";

export interface Database {
  public: {
    Tables: {
      profiles: TableDefinition<
        {
          id: string;
          full_name: string;
          avatar_url: string | null;
        } & TimestampColumns,
        "id"
      >;
      clients: TableDefinition<
        {
          id: string;
          owner_id: string;
          name: string;
          niche: string | null;
          description: string | null;
          social_network: string | null;
          account_url: string | null;
          contact_name: string | null;
          contact_info: string | null;
          start_date: string | null;
          status: ClientStatus;
        } & TimestampColumns,
        "owner_id" | "name"
      >;
      tasks: TableDefinition<
        {
          id: string;
          owner_id: string;
          client_id: string | null;
          title: string;
          description: string | null;
          status: TaskStatus;
          priority: TaskPriority;
          position: number;
          deadline: string | null;
        } & TimestampColumns,
        "owner_id" | "title"
      >;
      content_posts: TableDefinition<
        {
          id: string;
          owner_id: string;
          client_id: string | null;
          title: string;
          text: string | null;
          social_network: string;
          format: ContentFormat;
          status: ContentStatus;
          scheduled_at: string | null;
          materials_url: string | null;
        } & TimestampColumns,
        "owner_id" | "title" | "social_network" | "format"
      >;
      reports: TableDefinition<
        {
          id: string;
          owner_id: string;
          client_id: string;
          period_start: string;
          period_end: string;
          followers: number;
          reach: number;
          views: number;
          likes: number;
          comments: number;
          saves: number;
          profile_visits: number;
        } & TimestampColumns,
        | "owner_id"
        | "client_id"
        | "period_start"
        | "period_end"
        | "followers"
        | "reach"
        | "views"
        | "likes"
        | "comments"
        | "saves"
        | "profile_visits"
      >;
      ideas: TableDefinition<
        {
          id: string;
          owner_id: string;
          client_id: string | null;
          content_post_id: string | null;
          title: string;
          description: string | null;
          category: IdeaCategory;
        } & TimestampColumns,
        "owner_id" | "title" | "category"
      >;
    };
    Views: Record<string, never>;
    Functions: Record<string, never>;
    Enums: {
      client_status: ClientStatus;
      task_status: TaskStatus;
      task_priority: TaskPriority;
      content_format: ContentFormat;
      content_status: ContentStatus;
      idea_category: IdeaCategory;
    };
    CompositeTypes: Record<string, never>;
  };
}
