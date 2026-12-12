#pragma once

#include "token.h"

#include <cstddef>
#include <string_view>
#include <vector>

namespace lexer {

class Lexer {
public:
    explicit Lexer(std::string_view source);
    Token next();

private:
    char current() const;
    void advance(std::size_t count = 1);
    void skipWhitespace();
    TokenType readTokenType();
    TokenType readWord();
    TokenType readNumber();
    TokenType readQuotedLiteral();
    [[noreturn]] void fail(std::size_t column, std::string_view message) const;

    std::string_view source_;
    std::size_t position_ = 0;
    std::size_t line_ = 1;
    std::size_t column_ = 1;
};


std::vector<Token> tokenize(std::string_view source);

} // namespace lexer
