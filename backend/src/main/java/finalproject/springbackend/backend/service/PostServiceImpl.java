package finalproject.springbackend.backend.service;

import finalproject.springbackend.backend.entity.Post;
import finalproject.springbackend.backend.repository.PostRepository;
import finalproject.springbackend.backend.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.security.access.AccessDeniedException;

import java.util.List;

@Service
@RequiredArgsConstructor
public class PostServiceImpl implements PostService {

    private final PostRepository postRepository;
    private final UserRepository userRepository;
    private final finalproject.springbackend.backend.repository.CommentRepository commentRepository;

    @Override
    public List<Post> getAllPosts() {
        return postRepository.findAllByOrderByCreatedAtDesc();
    }

    @Override
    public Post createPost(String title, String content, Long authorId) {
        var author = userRepository.findById(authorId)
                .orElseThrow(() -> new IllegalArgumentException("작성자 정보가 올바르지 않습니다."));
        var post = Post.builder()
                .title(title)
                .content(content)
                .author(author)
                .build();
        return postRepository.save(post);
    }

    @Override
    @Transactional
    public void deletePostByIdAndAuthor(Long postId, String email) {
        Post post = postRepository.findById(postId)
                .orElseThrow(() -> new java.util.NoSuchElementException("게시글이 존재하지 않습니다."));
        if (!post.getAuthor().getEmail().equals(email)) {
            throw new AccessDeniedException("본인 글만 삭제할 수 있습니다.");
        }
        // 댓글이 외래키로 글을 참조하므로 먼저 지운다
        commentRepository.deleteByPostId(postId);
        postRepository.delete(post);
    }
}
