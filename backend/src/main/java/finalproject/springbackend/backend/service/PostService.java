package finalproject.springbackend.backend.service;

import finalproject.springbackend.backend.entity.Post;
import java.util.List;

public interface PostService {
    List<Post> getAllPosts();
    Post createPost(String title, String content, Long authorId);
    void deletePostByIdAndAuthor(Long postId, String email); // 선언
}