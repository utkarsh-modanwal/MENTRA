export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type MoodValue = 'very_low' | 'low' | 'okay' | 'good' | 'great'

export type EmotionTag =
  | 'happy'
  | 'calm'
  | 'sad'
  | 'anxious'
  | 'angry'
  | 'tired'
  | 'hopeful'
  | 'lonely'
  | 'grateful'
  | 'overwhelmed'
  | 'stressed'
  | 'motivated'
  | 'confused'
  | 'excited'

export type Database = {
  __InternalSupabase: {
    PostgrestVersion: '12'
  }
  public: {
    Tables: {
      profiles: {
        Row: {
          id: string
          full_name: string | null
          email: string | null
          timezone: string | null
          created_at: string
          updated_at: string
        }
        Insert: {
          id: string
          full_name?: string | null
          email?: string | null
          timezone?: string | null
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          full_name?: string | null
          email?: string | null
          timezone?: string | null
          created_at?: string
          updated_at?: string
        }
        Relationships: []
      }
      mood_check_ins: {
        Row: {
          id: string
          user_id: string
          check_in_date: string
          mood: MoodValue
          intensity: number
          emotion_tags: EmotionTag[]
          reflection: string | null
          created_at: string
        }
        Insert: {
          id?: string
          user_id?: string
          check_in_date: string
          mood: MoodValue
          intensity: number
          emotion_tags?: EmotionTag[]
          reflection?: string | null
          created_at?: string
        }
        Update: {
          id?: string
          user_id?: string
          check_in_date?: string
          mood?: MoodValue
          intensity?: number
          emotion_tags?: EmotionTag[]
          reflection?: string | null
          created_at?: string
        }
        Relationships: []
      }
      journal_entries: {
        Row: {
          id: string
          user_id: string
          title: string
          content: string
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          user_id?: string
          title: string
          content: string
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          user_id?: string
          title?: string
          content?: string
          created_at?: string
          updated_at?: string
        }
        Relationships: []
      }
      wellness_assessments: {
        Row: {
          id: string
          user_id: string
          answers: number[]
          total_score: number
          created_at: string
        }
        Insert: {
          id?: string
          user_id?: string
          answers: number[]
          total_score: number
          created_at?: string
        }
        Update: {
          id?: string
          user_id?: string
          answers?: number[]
          total_score?: number
          created_at?: string
        }
        Relationships: []
      }
    }
    Views: Record<string, never>
    Functions: Record<string, never>
    Enums: Record<string, never>
    CompositeTypes: Record<string, never>
  }
}
