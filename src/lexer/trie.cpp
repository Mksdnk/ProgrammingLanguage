#include "trie.h"

#include <stdexcept>

namespace lexer {

void Trie::insert(std::string_view lexeme, TokenType type) {
    if (lexeme.empty()) {
        throw std::invalid_argument("Лексема для бора не может быть пустой");
    }

    std::size_t nodeIndex = 0;
    for (char symbol : lexeme) {
        const auto child = nodes_[nodeIndex].children.find(symbol);
        if (child != nodes_[nodeIndex].children.end()) {
            nodeIndex = child->second;
            continue;
        }

        const std::size_t nextNodeIndex = nodes_.size();
        nodes_.emplace_back();
        nodes_[nodeIndex].children.emplace(symbol, nextNodeIndex);
        nodeIndex = nextNodeIndex;
    }

    nodes_[nodeIndex].type = type;
}

std::optional<TokenType> Trie::findExact(std::string_view lexeme) const {
    const auto match = findLongestPrefix(lexeme);
    if (match && match->length == lexeme.size()) {
        return match->type;
    }
    return std::nullopt;
}

std::optional<Trie::Match> Trie::findLongestPrefix(std::string_view text) const {
    std::optional<Match> match;
    std::size_t nodeIndex = 0;

    for (std::size_t i = 0; i < text.size(); ++i) {
        const auto& children = nodes_[nodeIndex].children;
        const auto child = children.find(text[i]);
        if (child == children.end()) {
            break;
        }

        nodeIndex = child->second;
        if (const auto type = nodes_[nodeIndex].type) {
            match = Match{*type, i + 1};
        }
    }

    return match;
}

} // namespace lexer
