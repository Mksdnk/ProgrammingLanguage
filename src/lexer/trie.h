#pragma once

#include "token.h"

#include <cstddef>
#include <optional>
#include <string_view>
#include <unordered_map>
#include <vector>

namespace lexer {

class Trie {
public:
    struct Match {
        TokenType type;
        std::size_t length;
    };

    void insert(std::string_view lexeme, TokenType type);
    std::optional<TokenType> findExact(std::string_view lexeme) const;
    std::optional<Match> findLongestPrefix(std::string_view text) const;

private:
    struct Node {
        std::unordered_map<char, std::size_t> children;
        std::optional<TokenType> type;
    };

    std::vector<Node> nodes_{1};
};

} // namespace lexer
