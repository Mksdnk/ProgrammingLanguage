#pragma once

#include "ast.h"
#include "lexer/lexer.h"

#include <cstddef>
#include <deque>
#include <initializer_list>
#include <string_view>

namespace parser {

class Parser {
public:
    explicit Parser(std::string_view source);
    Node parse();

private:
    const lexer::Token& peek(std::size_t offset = 0);
    lexer::Token take();
    bool at(std::string_view lexeme);
    bool match(std::string_view lexeme);
    lexer::Token expect(std::string_view lexeme);
    lexer::Token expectIdentifier();
    [[noreturn]] void fail(std::string_view message);

    bool startsVariable();
    Node parseDeclaration();
    Node parseTypeAlias();
    Node parseType();
    Node parseFunction(Node type, lexer::Token name);
    Node parseVariable();
    Node parseVariable(Node type, lexer::Token name);

    Node parseBlock();
    Node parseStatement();
    Node parseIf();
    Node parseWhile();
    Node parseFor();
    Node parseReturn();
    Node parseRead();
    Node parsePrint();

    using ParseOperand = Node (Parser::*)();
    Node parseBinary(ParseOperand parseOperand, std::initializer_list<std::string_view> operators);
    Node parseOptionalExpression(std::string_view closing);
    Node parseExpression();
    Node parseAssignment();
    Node parseLogicalOr();
    Node parseLogicalAnd();
    Node parseBitwiseOr();
    Node parseBitwiseXor();
    Node parseBitwiseAnd();
    Node parseEquality();
    Node parseRelational();
    Node parseShift();
    Node parseAdditive();
    Node parseMultiplicative();
    Node parseUnary();
    Node parseCast();
    Node parsePostfix();
    Node parsePrimary();
    Node parseLvalue();
    Node parseIndex(Node base);
    void parseArguments(Node& node, std::string_view closing);

    lexer::Lexer lexer_;
    std::deque<lexer::Token> tokens_;
};

} // namespace parser
