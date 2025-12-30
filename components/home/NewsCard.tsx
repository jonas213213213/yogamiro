import Link from 'next/link';
import { Calendar, User } from 'lucide-react';
import { News } from '@/types';
import { format } from 'date-fns';

interface NewsCardProps {
  news: News;
}

export default function NewsCard({ news }: NewsCardProps) {
  const publishedDate = news.published_at 
    ? format(new Date(news.published_at), "dd/MM/yyyy")
    : format(new Date(news.created_at), "dd/MM/yyyy");

  return (
    <Link
      href={`/noticias/${news.slug}`}
      className="bg-ro-dark-lighter rounded-lg overflow-hidden card-hover block"
    >
      {news.image_url && (
        <div className="w-full h-48 overflow-hidden">
          <img
            src={news.image_url}
            alt={news.title}
            className="w-full h-full object-cover"
          />
        </div>
      )}
      <div className="p-6">
        {news.featured && (
          <span className="inline-block px-3 py-1 bg-yellow-500 text-black text-xs font-bold rounded-full mb-3">
            Destaque
          </span>
        )}
        <h3 className="text-xl font-heading mb-2 text-white hover:text-yellow-500 transition-colors">
          {news.title}
        </h3>
        {news.excerpt && (
          <p className="text-gray-400 mb-4 text-sm line-clamp-2">{news.excerpt}</p>
        )}
        <div className="flex items-center justify-between text-xs text-gray-500">
          <div className="flex items-center space-x-1">
            <Calendar className="w-3 h-3" />
            <span>{publishedDate}</span>
          </div>
          <div className="flex items-center space-x-1">
            <User className="w-3 h-3" />
            <span>{news.author_name || 'Admin'}</span>
          </div>
        </div>
      </div>
    </Link>
  );
}

