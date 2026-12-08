#include "lexer.h"

#include "trie.h"

#include <stdexcept>
#include <string>

namespace lexer {
namespace {

struct FixedLexeme {
    std::string_view text;
    TokenType type;
};

constexpr FixedLexeme fixedLexemes[] = {
    {"typedef", TokenType::Keyword},
    {"int", TokenType::Keyword},
    {"float", TokenType::Keyword},
    {"bool", TokenType::Keyword},
    {"char", TokenType::Keyword},
    {"string", TokenType::Keyword},
    {"void", TokenType::Keyword},
    {"if", TokenType::Keyword},
    {"else", TokenType::Keyword},
    {"while", TokenType::Keyword},
    {"for", TokenType::Keyword},
    {"return", TokenType::Keyword},
    {"break", TokenType::Keyword},
    {"continue", TokenType::Keyword},
    {"cast", TokenType::Keyword},
    {"read", TokenType::Keyword},
    {"print", TokenType::Keyword},

    {"true", TokenType::BooleanLiteral},
    {"false", TokenType::BooleanLiteral},

    {"=", TokenType::Operator},
    {"||", TokenType::Operator},
    {"&&", TokenType::Operator},
    {"|", TokenType::Operator},
    {"^", TokenType::Operator},
    {"&", TokenType::Operator},
    {"==", TokenType::Operator},
    {"!=", TokenType::Operator},
    {"<", TokenType::Operator},
    {"<=", TokenType::Operator},
    {">", TokenType::Operator},
    {">=", TokenType::Operator},
    {"<<", TokenType::Operator},
    {">>", TokenType::Operator},
    {"+", TokenType::Operator},
    {"-", TokenType::Operator},
    {"*", TokenType::Operator},
    {"/", TokenType::Operator},
    {"%", TokenType::Operator},
    {"!", TokenType::Operator},
    {"~", TokenType::Operator},

    {"(", TokenType::Delimiter},
    {")", TokenType::Delimiter},
    {"[", TokenType::Delimiter},
    {"]", TokenType::Delimiter},
    {"{", TokenType::Delimiter},
    {"}", TokenType::Delimiter},
    {",", TokenType::Delimiter},
    {";", TokenType::Delimiter},
};

constexpr std::string_view whitespace = " \t\n\r\f\v";

const Trie& fixedTokenTrie() {
    static const Trie trie = [] {
        Trie result;
        for (const auto& lexeme : fixedLexemes) {
            result.insert(lexeme.text, lexeme.type);
        }
        return result;
    }();
    return trie;
}

bool isIdentifierStart(char symbol) {
    return (symbol >= 'a' && symbol <= 'z') ||
           (symbol >= 'A' && symbol <= 'Z') || symbol == '_';
}

bool isDigit(char symbol) {
    return symbol >= '0' && symbol <= '9';
}

} // namespace

Lexer::Lexer(std::string_view source) : source_(source) {}

Token Lexer::next() {
    skipWhitespace();
    if (position_ == source_.size()) {
        return {TokenType::End, {}, line_, column_};
    }

    const auto start = position_;
    const auto startColumn = column_;
    const auto type = readTokenType();
    return {type, std::string(source_.substr(start, position_ - start)), line_, startColumn};
}

char Lexer::current() const {
    return position_ < source_.size() ? source_[position_] : '\0';
}

void Lexer::advance(std::size_t count) {
    position_ += count;
    column_ += count;
}

void Lexer::skipWhitespace() {
    while (whitespace.find(current()) != std::string_view::npos) {
        const char symbol = current();
        advance();
        if (symbol == '\r' && current() == '\n') {
            advance();
        }
        if (symbol == '\r' || symbol == '\n') {
            ++line_;
            column_ = 1;
        }
    }
}

TokenType Lexer::readTokenType() {
    const char first = current();
    if (isIdentifierStart(first)) {
        return readWord();
    }
    const auto match = fixedTokenTrie().findLongestPrefix(source_.substr(position_));
    if (match) {
        advance(match->length);
        return match->type;
    }
    throw std::runtime_error("недопустимый символ");
}

TokenType Lexer::readWord() {
    const auto start = position_;
    do {
        advance();
    } while (isIdentifierStart(current()) || isDigit(current()));

    const auto word = source_.substr(start, position_ - start);
    return fixedTokenTrie().findExact(word).value_or(TokenType::Identifier);
}

} // namespace lexer
