import { IsNotEmpty, Length, IsUUID } from 'class-validator';

export class CreateCommentDto {
  @IsNotEmpty()
  @Length(1, 1000)
  text: string;

  @IsNotEmpty()
  @IsUUID()
  task_id: string;
}
