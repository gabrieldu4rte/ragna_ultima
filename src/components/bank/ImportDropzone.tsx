import { useState, type DragEvent } from 'react';
import type { BankCategory } from '../../spriteBank/types';
import { importFiles } from '../../spriteBank/localBank';
import styles from './Bank.module.css';

/** Importa várias imagens de uma vez (arrastar e soltar ou seletor) para o banco local. */
export function ImportDropzone() {
  const [category, setCategory] = useState<BankCategory>('monster');
  const [over, setOver] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  const run = async (files: FileList | null) => {
    if (!files?.length) return;
    try {
      const count = await importFiles(Array.from(files), category);
      setMessage(count ? `${count} sprite(s) importado(s).` : 'Nenhuma imagem válida.');
    } catch (error) {
      console.error(error);
      setMessage('Falha ao importar.');
    }
  };

  const onDrop = (event: DragEvent) => {
    event.preventDefault();
    setOver(false);
    void run(event.dataTransfer.files);
  };

  return (
    <div
      className={styles.dropzone}
      data-over={over || undefined}
      onDragOver={(e) => {
        e.preventDefault();
        setOver(true);
      }}
      onDragLeave={() => setOver(false)}
      onDrop={onDrop}
    >
      <span>Arraste imagens (PNG, GIF, WebP) aqui. O nome do arquivo vira o nome do sprite.</span>
      <div className={styles.importRow}>
        <select value={category} onChange={(e) => setCategory(e.target.value as BankCategory)} aria-label="Categoria da importação">
          <option value="monster">Monstros</option>
          <option value="class">Classes</option>
        </select>
        <label className={styles.fileButton}>
          Importar arquivos
          <input
            type="file"
            multiple
            accept="image/png,image/gif,image/webp"
            className="sr-only"
            onChange={(e) => {
              void run(e.target.files);
              e.target.value = '';
            }}
          />
        </label>
      </div>
      {message && <p className={styles.notice}>{message}</p>}
    </div>
  );
}
