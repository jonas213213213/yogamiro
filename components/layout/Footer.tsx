'use client';

import Link from 'next/link';
import { Facebook, Instagram, Youtube, MessageCircle } from 'lucide-react';
import { useEffect, useState } from 'react';

export default function Footer() {
  const currentYear = new Date().getFullYear();
  const [footerColor, setFooterColor] = useState<string>('#1e293b');
  const [previousSectionColor, setPreviousSectionColor] = useState<string>('#1e293b');

  // Função para converter hex para rgba
  const hexToRgba = (hex: string, alpha: number): string => {
    const r = parseInt(hex.slice(1, 3), 16);
    const g = parseInt(hex.slice(3, 5), 16);
    const b = parseInt(hex.slice(5, 7), 16);
    return `rgba(${r}, ${g}, ${b}, ${alpha})`;
  };

  useEffect(() => {
    // Carregar cor do footer diretamente da API
    const loadFooterColor = async () => {
      try {
        const { settingsCache } = await import('@/lib/settings-cache-client');
        const cachedColors = settingsCache.get<Record<string, string>>('colors');
        
        if (cachedColors?.footer_color) {
          const footer = cachedColors.footer_color.trim();
          setFooterColor(footer.startsWith('#') ? footer : '#1e293b');
          return;
        }
      } catch (error) {
        console.error('Erro ao carregar cor do footer do cache:', error);
      }
      
      // Fallback: tentar ler da variável CSS
      try {
        const root = getComputedStyle(document.documentElement);
        const footer = root.getPropertyValue('--color-footer').trim() || '#1e293b';
        setFooterColor(footer.startsWith('#') ? footer : '#1e293b');
      } catch (error) {
        setFooterColor('#1e293b');
      }
    };

    // Carregar cor do footer e da seção anterior
    const loadColors = () => {
      loadFooterColor();

      try {
        // Usar cor de fundo principal como fallback para a seção anterior
        const root = getComputedStyle(document.documentElement);
        const bgMain = root.getPropertyValue('--color-bg-main').trim() || '#0f172a';
        setPreviousSectionColor(bgMain.startsWith('#') ? bgMain : '#0f172a');
      } catch (error) {
        console.error('Erro ao carregar cores do footer:', error);
        setPreviousSectionColor('#1e293b');
      }
    };

    // Carregar cores imediatamente
    loadColors();
    
    // Tentar carregar novamente após um delay para garantir que as variáveis CSS estão definidas
    setTimeout(() => loadColors(), 100);
    setTimeout(() => loadColors(), 500);
    setTimeout(() => loadColors(), 1000);

    // Tentar carregar cor da seção anterior (notícias) via API de forma assíncrona e não bloqueante
    const loadNewsColor = async () => {
      try {
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), 2000); // Timeout de 2 segundos
        
        const res = await fetch('/api/settings?group=visual', {
          signal: controller.signal,
        });
        
        clearTimeout(timeoutId);
        
        if (res.ok) {
          const data = await res.json();
          if (data.settings?.cor_fundo_noticias) {
            setPreviousSectionColor(data.settings.cor_fundo_noticias);
          }
        }
      } catch (error) {
        // Silenciosamente ignorar erros de fetch - já temos fallback
      }
    };

    // Carregar cor das notícias de forma assíncrona após um delay
    const timer = setTimeout(() => {
      loadNewsColor();
    }, 500);

    // Escutar mudanças de cores e configurações visuais
    const handleColorUpdate = () => {
      setTimeout(() => loadColors(), 100);
      setTimeout(() => loadColors(), 300);
      setTimeout(() => loadColors(), 500);
    };

    const handleVisualUpdate = (e: CustomEvent) => {
      if (e.detail?.cor_fundo_noticias) {
        setPreviousSectionColor(e.detail.cor_fundo_noticias);
      }
      setTimeout(() => loadColors(), 100);
      setTimeout(() => loadColors(), 300);
    };

    window.addEventListener('color-updated', handleColorUpdate);
    window.addEventListener('colors-loaded', handleColorUpdate);
    window.addEventListener('colors-saved', handleColorUpdate);
    window.addEventListener('visual-updated', handleVisualUpdate as EventListener);
    window.addEventListener('visual-settings-updated', handleVisualUpdate as EventListener);
    
    // Atualizar periodicamente para garantir que a cor está sempre correta
    const interval = setInterval(() => {
      loadColors();
    }, 2000);
    
    return () => {
      clearTimeout(timer);
      clearInterval(interval);
      window.removeEventListener('color-updated', handleColorUpdate);
      window.removeEventListener('colors-loaded', handleColorUpdate);
      window.removeEventListener('colors-saved', handleColorUpdate);
      window.removeEventListener('visual-updated', handleVisualUpdate as EventListener);
      window.removeEventListener('visual-settings-updated', handleVisualUpdate as EventListener);
    };
  }, []);

  return (
    <>
      <style dangerouslySetInnerHTML={{
        __html: `
          footer.footer-gradient::before {
            content: '';
            position: absolute;
            top: -128px;
            left: 0;
            right: 0;
            height: 128px;
            pointer-events: none;
            background: linear-gradient(to bottom, 
              ${hexToRgba(previousSectionColor, 0)} 0%, 
              ${hexToRgba(previousSectionColor, 0)} 50%, 
              ${hexToRgba(footerColor, 0.2)} 70%, 
              ${hexToRgba(footerColor, 0.5)} 85%, 
              ${hexToRgba(footerColor, 0.8)} 95%, 
              ${hexToRgba(footerColor, 1)} 100%);
          }
        `
      }} />
      <footer 
        className="footer-gradient relative mt-auto overflow-visible" 
        style={{ backgroundColor: `var(--color-footer, ${footerColor})` }}
      >
        <div className="container mx-auto px-4 py-12 relative z-10">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
          {/* Sobre */}
          <div>
            <h3 className="text-xl font-heading text-yellow-500 mb-4">Sobre</h3>
            <ul className="space-y-2">
              <li>
                <Link href="/sobre" className="text-gray-400 hover:text-yellow-500 transition-colors">
                  História
                </Link>
              </li>
              <li>
                <Link href="/sobre#equipe" className="text-gray-400 hover:text-yellow-500 transition-colors">
                  Equipe
                </Link>
              </li>
              <li>
                <Link href="/sobre#parceiros" className="text-gray-400 hover:text-yellow-500 transition-colors">
                  Parceiros
                </Link>
              </li>
            </ul>
          </div>

          {/* Links Úteis */}
          <div>
            <h3 className="text-xl font-heading text-yellow-500 mb-4">Links Úteis</h3>
            <ul className="space-y-2">
              <li>
                <Link href="/downloads" className="text-gray-400 hover:text-yellow-500 transition-colors">
                  Downloads
                </Link>
              </li>
              <li>
                <Link href="/suporte" className="text-gray-400 hover:text-yellow-500 transition-colors">
                  Suporte
                </Link>
              </li>
              <li>
                <Link href="/regras" className="text-gray-400 hover:text-yellow-500 transition-colors">
                  Regras
                </Link>
              </li>
              <li>
                <a
                  href="https://wiki.yogamiro.com"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-gray-400 hover:text-yellow-500 transition-colors"
                >
                  Wiki
                </a>
              </li>
            </ul>
          </div>

          {/* Comunidade */}
          <div>
            <h3 className="text-xl font-heading text-yellow-500 mb-4">Comunidade</h3>
            <ul className="space-y-2">
              <li>
                <a
                  href="https://discord.gg/ragnatrue"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center space-x-2 text-gray-400 hover:text-yellow-500 transition-colors"
                >
                  <MessageCircle className="w-4 h-4" />
                  <span>Discord</span>
                </a>
              </li>
              <li>
                <Link href="/forum" className="text-gray-400 hover:text-yellow-500 transition-colors">
                  Fórum
                </Link>
              </li>
              <li>
                <Link href="/votacao" className="text-gray-400 hover:text-yellow-500 transition-colors">
                  Votar no Servidor
                </Link>
              </li>
            </ul>
          </div>

          {/* Legal */}
          <div>
            <h3 className="text-xl font-heading text-yellow-500 mb-4">Legal</h3>
            <ul className="space-y-2">
              <li>
                <Link href="/termos" className="text-gray-400 hover:text-yellow-500 transition-colors">
                  Termos de Uso
                </Link>
              </li>
              <li>
                <Link href="/privacidade" className="text-gray-400 hover:text-yellow-500 transition-colors">
                  Privacidade
                </Link>
              </li>
              <li>
                <Link href="/contato" className="text-gray-400 hover:text-yellow-500 transition-colors">
                  Contato
                </Link>
              </li>
            </ul>
          </div>
        </div>

        {/* Redes Sociais e Copyright */}
        <div className="border-t border-gray-700 mt-8 pt-8 flex flex-col md:flex-row justify-between items-center">
          <div className="flex space-x-4 mb-4 md:mb-0">
            <a
              href="https://facebook.com/yogamiro"
              target="_blank"
              rel="noopener noreferrer"
              className="text-gray-400 hover:text-yellow-500 transition-colors"
            >
              <Facebook className="w-6 h-6" />
            </a>
            <a
              href="https://instagram.com/yogamiro"
              target="_blank"
              rel="noopener noreferrer"
              className="text-gray-400 hover:text-yellow-500 transition-colors"
            >
              <Instagram className="w-6 h-6" />
            </a>
            <a
              href="https://youtube.com/yogamiro"
              target="_blank"
              rel="noopener noreferrer"
              className="text-gray-400 hover:text-yellow-500 transition-colors"
            >
              <Youtube className="w-6 h-6" />
            </a>
            <a
              href="https://discord.gg/yogamiro"
              target="_blank"
              rel="noopener noreferrer"
              className="text-gray-400 hover:text-yellow-500 transition-colors"
            >
              <MessageCircle className="w-6 h-6" />
            </a>
          </div>
          <p className="text-gray-400 text-sm">
            © {currentYear} YogamiRO. Todos os direitos reservados.
          </p>
        </div>
      </div>
    </footer>
    </>
  );
}

