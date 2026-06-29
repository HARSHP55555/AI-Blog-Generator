'use client';

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Eye, Trash2, Copy, Calendar } from 'lucide-react';

interface BlogEntry {
  id: string;
  title: string;
  topic: string;
  createdAt: Date;
  wordCount: number;
  preview: string;
}

interface BlogLibraryProps {
  blogs?: BlogEntry[];
  onView?: (id: string) => void;
  onDelete?: (id: string) => void;
  onDuplicate?: (id: string) => void;
}

export function BlogLibrary({ blogs = [], onView, onDelete, onDuplicate }: BlogLibraryProps) {
  if (blogs.length === 0) {
    return (
      <Card className="w-full">
        <CardHeader>
          <CardTitle>Blog Library</CardTitle>
          <CardDescription>Your saved blog posts will appear here</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="text-center py-12">
            <p className="text-gray-500 mb-4">No blogs yet. Create your first one to get started!</p>
          </div>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="w-full">
      <CardHeader>
        <CardTitle>Blog Library</CardTitle>
        <CardDescription>{blogs.length} blog posts saved</CardDescription>
      </CardHeader>
      <CardContent>
        <div className="space-y-4">
          {blogs.map((blog) => (
            <div
              key={blog.id}
              className="flex items-start justify-between p-4 rounded-lg border border-gray-200 hover:border-gray-300 transition-colors"
            >
              <div className="flex-1 min-w-0">
                <h3 className="font-semibold text-gray-900 truncate">{blog.title}</h3>
                <p className="text-sm text-gray-600 mt-1 line-clamp-2">{blog.preview}</p>
                <div className="flex items-center gap-4 mt-2 text-xs text-gray-500">
                  <span className="flex items-center gap-1">
                    <Calendar className="h-3 w-3" />
                    {blog.createdAt.toLocaleDateString()}
                  </span>
                  <span>{blog.wordCount} words</span>
                  <span>Topic: {blog.topic}</span>
                </div>
              </div>

              <div className="flex gap-2 ml-4 flex-shrink-0">
                {onView && (
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => onView(blog.id)}
                    title="View blog"
                  >
                    <Eye className="h-4 w-4" />
                  </Button>
                )}
                {onDuplicate && (
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => onDuplicate(blog.id)}
                    title="Duplicate and regenerate"
                  >
                    <Copy className="h-4 w-4" />
                  </Button>
                )}
                {onDelete && (
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => onDelete(blog.id)}
                    title="Delete blog"
                    className="text-red-600 hover:text-red-700"
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                )}
              </div>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}
