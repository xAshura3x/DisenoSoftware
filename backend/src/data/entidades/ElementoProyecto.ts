import { Column, ManyToOne, PrimaryGeneratedColumn, JoinColumn } from 'typeorm';
import { Proyecto } from './Proyecto';

export interface ObservadorElemento {
  actualizar(elemento: ElementoProyecto): void | Promise<void>;
}

export abstract class ElementoProyecto {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({ type: 'varchar', length: 150 })
  nombre!: string;

  @Column({ type: 'varchar', length: 50 })
  identificador!: string;

  @Column({ type: 'text' })
  descripcion!: string;

  @ManyToOne(() => Proyecto, { nullable: false, onDelete: 'CASCADE' })
  @JoinColumn({ name: 'id_proyecto' })
  proyecto!: Proyecto;

  private observadores: ObservadorElemento[] = [];

  suscribir(observador: ObservadorElemento): void {
    if (!this.observadores.includes(observador)) {
      this.observadores.push(observador);
    }
  }

  desuscribir(observador: ObservadorElemento): void {
    this.observadores = this.observadores.filter((obs) => obs !== observador);
  }

  async notificar(): Promise<void> {
    await Promise.all(this.observadores.map((observador) => observador.actualizar(this)));
  }
}
