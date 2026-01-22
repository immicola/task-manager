import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Comment } from './entities/comment.entity';
import { CreateCommentDto } from './dto/create-comment.dto';
import { UpdateCommentDto } from './dto/update-comment.dto';
import { User } from '../users/entities/user.entity';
import { Task } from '../tasks/entities/task.entity';

@Injectable()
export class CommentsService {
  constructor(
    @InjectRepository(Comment)
    private commentsRepository: Repository<Comment>,
    @InjectRepository(Task)
    private tasksRepository: Repository<Task>,
  ) {}

  async create(taskId: string, createCommentDto: CreateCommentDto, user: User) {
    const task = await this.tasksRepository.findOne({ where: { id: taskId } });
    if (!task) throw new NotFoundException('Task not found');

    const comment = this.commentsRepository.create({
      ...createCommentDto,
      task,
      user,
    });
    return this.commentsRepository.save(comment);
  }

  async findAll(taskId: string) {
    return this.commentsRepository.find({
      where: { task: { id: taskId } },
      relations: ['user'],
      order: { created_at: 'DESC' },
    });
  }

  async findOne(id: string) {
    const comment = await this.commentsRepository.findOne({
      where: { id },
      relations: ['user', 'task'],
    });
    if (!comment) throw new NotFoundException('Comment not found');
    return comment;
  }

  async update(id: string, updateCommentDto: UpdateCommentDto, user: User) {
    const comment = await this.findOne(id);
    if (comment.user.id !== user.id) {
      throw new Error('Only comment author can update it');
    }
    await this.commentsRepository.update(id, updateCommentDto);
    return this.findOne(id);
  }

  async remove(id: string, user: User) {
    const comment = await this.findOne(id);
    if (comment.user.id !== user.id) {
      throw new Error('Only comment author can delete it');
    }
    await this.commentsRepository.delete(id);
    return { message: 'Comment deleted' };
  }
}