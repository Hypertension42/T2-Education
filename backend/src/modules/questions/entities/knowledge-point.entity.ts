import {
  Entity,
  Column,
  ManyToOne,
  OneToMany,
  JoinColumn,
  Index,
} from 'typeorm';
import { BaseEntity } from '../../../shared/entities';
import { Subject } from './subject.entity';

/**
 * 知识点实体 - 树形结构
 * 用于对试题进行知识点分类
 */
@Entity('knowledge_points')
@Index(['subjectId', 'name', 'parentId'], { unique: true })
export class KnowledgePoint extends BaseEntity {
  @Column({ name: 'subject_id' })
  @Index()
  subjectId: string;

  @Column({ name: 'parent_id', nullable: true })
  @Index()
  parentId: string | null;

  @Column({ length: 100 })
  name: string;

  @Column({ type: 'text', nullable: true })
  description: string | null;

  @Column({ name: 'sort_order', type: 'int', default: 0 })
  sortOrder: number;

  @Column({ type: 'int', default: 1 })
  level: number;

  @Column({ type: 'varchar', length: 500, nullable: true })
  path: string | null;

  @Column({ name: 'question_count', type: 'int', default: 0 })
  questionCount: number;

  @Column({ name: 'is_active', type: 'boolean', default: true })
  isActive: boolean;

  // 关联：所属科目
  @ManyToOne(() => Subject, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'subject_id' })
  subject: Subject;

  // 关联：父知识点
  @ManyToOne(() => KnowledgePoint, (kp) => kp.children, {
    nullable: true,
    onDelete: 'CASCADE',
  })
  @JoinColumn({ name: 'parent_id' })
  parent: KnowledgePoint | null;

  // 关联：子知识点
  @OneToMany(() => KnowledgePoint, (kp) => kp.parent)
  children: KnowledgePoint[];
}
